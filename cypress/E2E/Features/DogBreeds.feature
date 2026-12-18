Feature: Extract all dog breeds information

  Scenario: Extract and save information and photos for all dog breeds
    Given I access the Dog Breeds API
    When I retrieve all dog breeds
    And I extract the name, description, life expectancy, available options and photos of each breed
    Then I should have the information of all dog breeds
    And I save all information and photos in one Excel file