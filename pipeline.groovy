pipeline {
    agent any

    environment {
        NODE_HOME = 'C:\\Program Files\\nodejs'
        PATH = "${env.PATH};${NODE_HOME}"
    }

    stages {
        stage('Verify Environment') {
            steps {
                echo 'Verifying Env Setup'
                bat 'node -v'
                bat 'npm -v'
                bat 'git --version'
            }
        }
        stage ('Checkout Code') {
            steps {
                echo 'Cheking out code from Github ..'
                checkout([
                    $class: 'GitSCM',
                    branches: [[name: '*/main']],
                    userRemoteConfigs: [[
                        url: 'https://github.com/mariemchbeb-dotcom/stage_automatisation',
                        credentialsId: 'G31'
                    ]]
                ])
            }
        }
        stage('Install Dependencies') {
            steps {
                echo 'Installing project dependencies'
                bat 'npm install'
            }
        }
        stage('Create Reports Directories') {
            steps{
                bat '''
                if not exist "cypress\\reports\\mochawesome" mkdir "cypress\\reports\\mochawesome"
                if not exist "cypress\\reports\\html_reports" mkdir "cypress\\reports\\html_reports"
                if exist "cypress\\reports\\mochawesome" del /q "cypress\\reports\\mochawesome\\*.json"
                '''
            }
        }
        stage('Run Cypress Tests') {
            steps {
                echo 'Running Cypress Tests in headless mode'
                script {
                    def cypressStatus = bat(
                        returnStatus: true,
                        script: 'npx cypress run --headless --browser chrome'
                    )

                    bat 'npx mochawesome-merge "cypress/reports/mochawesome/*.json" -o "cypress\\reports\\mochawesome\\merged.json"'
                    bat 'npx marge "cypress\\reports\\mochawesome\\merged.json" --reportDir "cypress\\reports\\html_reports" --reportFilename "mochawesome-report"'

                    if (cypressStatus != 0) {
                        error("Cypress tests failed with exit code ${cypressStatus}")
                    }
                }
            }
        }
    }
    post {
        always {
            powershell '''
            if (Test-Path 'cypress\\reports\\html_reports\\mochawesome-report.html') {
                Compress-Archive `
                    -Path 'cypress\\reports\\html_reports\\mochawesome-report.html', 'cypress\\reports\\html_reports\\assets' `
                    -DestinationPath 'cypress\\reports\\mochawesome-report.zip' `
                    -Force
            }
            '''
            archiveArtifacts artifacts: 'cypress/screenshots/**/*, cypress/reports/**/*', allowEmptyArchive: true
        }
    }
}