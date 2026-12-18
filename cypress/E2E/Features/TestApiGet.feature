Feature: Test Api Get


    Scenario: Test Api Get
        Given I send a GET request to the API endpoint
        Then I should receive a successful response with status code 200
          And I extract the dog breed names
          And I save the dog breeds in a CSV file