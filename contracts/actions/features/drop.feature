Feature: Pull a pebble down

  Scenario Outline: Gravity pulls a pebble down
    When I run "drop_pebble" with:
      | vy   | dt   |
      | <vy> | 0.25 |
    Then the output is "dropped"

    Examples:
      | vy   |
      | 0    |
      | -500 |
