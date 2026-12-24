
pipeline {
    agent any

    environment {
        NODE_HOME = 'C:\\Program Files\\nodejs'
        PATH = "${env.PATH};${NODE_HOME}"
        CYPRESS_EXIT = '0'
    }

    stages {

        stage('Verify Environment') {
            steps {
                echo 'Verifying Environment'

                bat 'node -v'
                bat 'npm -v'
                bat 'git --version'
            }
        }

        stage('Checkout Code') {
            steps {
                echo 'Checking out code from Github'

                checkout([
                    $class: 'GitSCM',
                    branches: [[name: '*/main']],
                    userRemoteConfigs: [[
                        url: 'https://github.com/Estou-maker/Stage_automatisation_G31.git',
                        credentialsId: 'autog31'
                    ]]
                ])
            }
        }

        stage('Install Dependencies') {
            steps {
                echo 'Installing Project Dependencies'
                bat 'npm install'
            }
        }

        stage('Create Reports Directories') {
            steps {
                bat '''
                if not exist "cypress\\reports\\mochawesome" mkdir "cypress\\reports\\mochawesome"
                if not exist "cypress\\reports\\html_reports" mkdir "cypress\\reports\\html_reports"

                del /q "cypress\\reports\\mochawesome\\*.json" 2>nul
                del /q "cypress\\reports\\html_reports\\*.html" 2>nul
                del /q "cypress\\reports\\merged-report.json" 2>nul
                '''
            }
        }

        stage('Run Cypress Tests') {
            steps {
                echo 'Running Cypress Tests'

                script {
                    def result = bat(
                        script: 'npx cypress run --headless --browser chrome',
                        returnStatus: true
                    )

                    env.CYPRESS_EXIT = result.toString()

                    echo "Cypress exit code: ${env.CYPRESS_EXIT}"
                }
            }
        }

        stage('Generate HTML Report') {
            steps {
                echo 'Generating Mochawesome HTML Report'

                bat '''
                echo Checking JSON reports...

                dir /b "cypress\\reports\\mochawesome\\*.json" >nul 2>&1

                if errorlevel 1 (
                    echo ERROR: No Mochawesome JSON files found!
                    exit /b 1
                )

                echo Merging JSON reports...

                call npx mochawesome-merge "cypress/reports/mochawesome/*.json" > "cypress/reports/merged-report.json"

                if errorlevel 1 (
                    echo ERROR: Mochawesome merge failed!
                    exit /b 1
                )

                echo Generating HTML report...

                call npx marge "cypress/reports/merged-report.json" --reportDir "cypress/reports/html_reports" --reportFilename "index"

                if errorlevel 1 (
                    echo ERROR: HTML report generation failed!
                    exit /b 1
                )

                if not exist "cypress\\reports\\html_reports\\index.html" (
                    echo ERROR: index.html not found!
                    exit /b 1
                )

                echo HTML report generated successfully!

                dir "cypress\\reports\\html_reports"
                '''
            }
        }

    }

    post {

        always {
            echo 'Publishing Mochawesome Report'

            publishHTML(target: [
                reportDir: 'cypress/reports/html_reports',
                reportFiles: 'index.html',
                reportName: 'Cypress Mochawesome Report',
                keepAll: true,
                alwaysLinkToLastBuild: true,
                allowMissing: true
            ])

            archiveArtifacts(
                artifacts: 'cypress/reports/**/*',
                allowEmptyArchive: true
            )

            script {
                if (env.CYPRESS_EXIT != '0' && currentBuild.currentResult == 'SUCCESS') {
                    currentBuild.result = 'UNSTABLE'
                }
            }
        }
    }
}
