Feature: Pull a pebble down

  Scenario Outline: Gravity pulls a pebble down by 1400 pixels per second in each second
    When I run "drop_pebble" with:
      | vy   | dt   |
      | <vy> | 0.25 |
    Then the output is "dropped":
      | vy       |
      | <result> |

    Examples:
      | vy   | result |
      | 0    | 350    |
      | -500 | -150   |
