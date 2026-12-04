Feature: A storm seed crackles

  Scenario Outline: A storm seed crackles when its wait is over, edge included
    When I run "crackle_storm" with:
      | since   | dt   | every |
      | <since> | 0.25 | 3     |
    Then the output is "crackles"

    Examples:
      | since |
      | 2.75  |
      | 4     |

  Scenario: A storm seed counts the time until its next crackle
    When I run "crackle_storm" with:
      | since | dt   | every |
      | 2.5   | 0.25 | 3     |
    Then the output is "waits":
      | since |
      | 2.75  |

  Scenario: A wait cannot be less than no time
    When I run "crackle_storm" with:
      | since | dt   | every |
      | -1    | 0.25 | 3     |
    Then the input is rejected by "minimum" of "seconds"
