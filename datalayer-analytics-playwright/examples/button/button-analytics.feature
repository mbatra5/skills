Feature: Button - DataLayer Analytics

  # One click pushes both events in the same tick: assert the first without
  # clearing, then the last with clearing.
  @analytics @buttonAnalytics @ctaClick @selectContent @critical
  Scenario: Verify select_content and cta_click events on primary button click
    Given I am on the "button" analytics "primary" page
    When I click the primary button
    Then the dataLayer should contain a matching "select_content" event
    And the dataLayer should contain expected "cta_click" event
