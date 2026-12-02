Feature: Give a moment of grace to a jump

  Scenario: A press waits a moment for footing, and footing stays a moment
    When I run "count_grace" with:
      | pressed | grounded | buffer | coyote | dt   |
      | true    | true     | 0      | 0      | 0.25 |
    Then the output is "grace"

  Scenario Outline: Each grace counts down to 0
    When I run "count_grace" with:
      | pressed | grounded | buffer   | coyote   | dt   |
      | false   | false    | <buffer> | <coyote> | 0.25 |
    Then the output is "grace":
      | buffer   | coyote   |
      | <left_b> | <left_c> |

    Examples:
      | buffer | coyote | left_b | left_c |
      | 0.5    | 0.75   | 0.25   | 0.5    |
      | 0.1    | 0.05   | 0      | 0      |
