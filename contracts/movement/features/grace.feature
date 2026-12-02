Feature: Give a moment of grace to a jump

  Scenario Outline: A press waits 0.12 seconds for footing, and footing stays 0.09 seconds
    When I run "count_grace" with:
      | pressed   | grounded   | buffer   | coyote   | dt   |
      | <pressed> | <grounded> | <buffer> | <coyote> | 0.25 |
    Then the output is "grace":
      | buffer   | coyote   |
      | <left_b> | <left_c> |

    Examples:
      | pressed | grounded | buffer | coyote | left_b | left_c |
      | true    | true     | 0      | 0      | 0.12   | 0.09   |
      | false   | false    | 0.5    | 0.75   | 0.25   | 0.5    |
      | false   | false    | 0.1    | 0.05   | 0      | 0      |
