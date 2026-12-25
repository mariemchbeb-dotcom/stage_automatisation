
pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        CYPRESS_EXIT = '0'
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Downloading project from GitHub...'

                // Dépôt public : pas besoin de credentialsId.
                git branch: 'main',
                    url: 'https://github.com/Estou-maker/Stage_automatisation_G31.git'
            }
        }

        stage('Install Dependencies') {
            steps {
                echo 'Installing dependencies...'

                bat '''
                    call npm install
                    if errorlevel 1 exit /b 1

                    call npm list mochawesome
                    if errorlevel 1 exit /b 1

                    call npm list mochawesome-merge
                    if errorlevel 1 exit /b 1

                    call npm list mochawesome-report-generator
                    if errorlevel 1 exit /b 1
                '''
            }
        }

        stage('Clean Previous Reports') {
            steps {
                echo 'Cleaning old reports...'

                bat '''
                    if exist "cypress\\reports\\json" (
                        rmdir /s /q "cypress\\reports\\json"
                    )

                    if exist "cypress\\reports\\html_reports" (
                        rmdir /s /q "cypress\\reports\\html_reports"
                    )

                    if exist "cypress\\reports\\merged-report.json" (
                        del /q "cypress\\reports\\merged-report.json"
                    )

                    mkdir "cypress\\reports\\json"
                    mkdir "cypress\\reports\\html_reports"
                '''
            }
        }

        stage('Run Cypress Tests') {
            steps {
                script {
                    def result = bat(
                        returnStatus: true,
                        script: '''
                            echo Starting Cypress tests...

                            call npx cypress run --headless --browser chrome

                            set "TEST_EXIT=%ERRORLEVEL%"

                            echo.
                            echo ===== CYPRESS EXIT CODE =====
                            echo %TEST_EXIT%

                            echo.
                            echo ===== MOCHawesome JSON FILES =====

                            dir /s /b "cypress\\reports\\json\\*.json"

                            exit /b %TEST_EXIT%
                        '''
                    )

                    env.CYPRESS_EXIT = result.toString()

                    echo "Cypress exit code: ${env.CYPRESS_EXIT}"

                    if (result != 0) {
                        echo 'Some Cypress tests failed. Continuing to generate the report.'
                    }
                }
            }
        }

        stage('Generate HTML Report') {
            steps {
                script {
                    def jsonFiles = bat(
                        returnStatus: true,
                        script: '''
                            if exist "cypress\\reports\\json\\*.json" (
                                exit /b 0
                            ) else (
                                exit /b 1
                            )
                        '''
                    )

                    if (jsonFiles == 0) {

                        echo 'Mochawesome JSON files found. Generating HTML report...'

                        try {
                            bat '''
                                echo ===== MERGING JSON FILES =====

                                call npx mochawesome-merge "cypress/reports/json/*.json" > "cypress/reports/merged-report.json"

                                if errorlevel 1 exit /b 1

                                echo ===== VALIDATING MERGED JSON =====

                                node -e "JSON.parse(require('fs').readFileSync('cypress/reports/merged-report.json','utf8')); console.log('JSON is valid')"

                                if errorlevel 1 exit /b 1

                                echo ===== GENERATING HTML =====

                                call npx marge "cypress/reports/merged-report.json" --reportDir "cypress/reports/html_reports" --reportFilename "index"

                                if errorlevel 1 exit /b 1

                                echo ===== HTML REPORT CONTENTS =====

                                dir "cypress\\reports\\html_reports"
                            '''

                            echo 'HTML report generated successfully.'

                        } catch (Exception e) {
                            echo "HTML report generation failed: ${e.getMessage()}"
                            currentBuild.result = 'UNSTABLE'
                        }

                    } else {
                        echo 'ERROR: No Mochawesome JSON files found.'
                        echo 'Check the Cypress reporter configuration and console output.'
                        currentBuild.result = 'UNSTABLE'
                    }
                }
            }
        }

        stage('Publish HTML Report') {
            steps {
                script {
                    if (fileExists('cypress/reports/html_reports/index.html')) {

                        publishHTML(target: [
                            allowMissing: false,
                            alwaysLinkToLastBuild: true,
                            keepAll: true,
                            reportDir: 'cypress/reports/html_reports',
                            reportFiles: 'index.html',
                            reportName: 'Mochawesome HTML Report'
                        ])

                        echo 'Mochawesome report published successfully!'

                    } else {
                        echo 'HTML report not found. Nothing to publish.'
                    }
                }
            }
        }
    }

    post {
        always {
            archiveArtifacts(
                artifacts: 'cypress/reports/**/*',
                allowEmptyArchive: true
            )

            script {
                if (env.CYPRESS_EXIT != '0') {
                    currentBuild.result = 'FAILURE'
                    echo 'Some Cypress tests failed.'
                }
            }
        }

        success {
            echo 'Pipeline completed successfully!'
        }

        failure {
            echo 'Pipeline failed. Please check the console output.'
        }
    }
}
