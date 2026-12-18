Feature: End-to-End ShoppingAPI

Background:
    Given I am logged in via API using authentication cookie

Scenario: Add product to cart and complete an order
Given I am on the products page
When I select the product options and add it to the carts
Then the product should be successfully added to the carts   


 When I complete the address steps
And I complete the payment step and confirm the orders
Then the orders should be successfully placed