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
                if not exist "cypress\\reports\\json" mkdir "cypress\\reports\\json"
                if not exist "cypress\\reports\\html_reports" mkdir "cypress\\reports\\html_reports"

                '''
            }
        }
        stage('Run Cypress Tests') {
            steps {
                echo 'Running Cypress Tests in headless mode'
            
                bat 'npx cypress run --headless --browser chrome'
            }
        }
    }
    post {
        always {
            archiveArtifacts artifacts: 'cypress/screenshots/**/*, cypress/reports/**/*', allowEmptyArchive: true
            publishHTML(target: [
                allowMissing: true,
                alwaysLinkToLastBuild: true,
                keepAll: true,
                reportDir: 'cypress/reports/html_reports',
                reportFiles: 'cucumber-report.html',
                reportName: 'Cypress Cucumber HTML Report'
            ])
        }
    }
}