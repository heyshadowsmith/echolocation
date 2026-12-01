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

  Scenario: A drop request needs the speed and the step
    When I run "drop_pebble" with:
      | vy |
      | 0  |
    Then the input is rejected by "required" of "drop_request"

  Scenario: A dropped pebble needs its speed
    When I check a "dropped" with:
      | vy |
      |    |
    Then the value is rejected by "required" of "dropped"
