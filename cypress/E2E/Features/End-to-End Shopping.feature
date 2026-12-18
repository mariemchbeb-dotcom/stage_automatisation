Feature: End-to-End Shopping

 Background: 
        Given I am on the login page
        When I enter valid credentials 
        Then I should be Logged In 

Scenario: Add product to cart and complete an order
    Given I am on the product page
When I select the product options and add it to the cart
Then the product should be successfully added to the cart   


    When I complete the address step
    And I complete the payment step and confirm the order
    Then the order should be successfully placed