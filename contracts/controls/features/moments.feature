Feature: Steer with the pad, slow the moment of death, and come back

  Scenario Outline: A key, or a drag of more than 0.3, runs that way
    When I run "steer_pad" with:
      | left_key   | right_key   | drag   |
      | <left_key> | <right_key> | <drag> |
    Then the output is "steering":
      | left   | right   |
      | <left> | <right> |

    Examples:
      | left_key | right_key | drag  | left  | right |
      | false    | false     | 0     | false | false |
      | false    | false     | -0.3  | false | false |
      | false    | false     | -0.31 | true  | false |
      | false    | false     | 0.3   | false | false |
      | false    | false     | 0.31  | false | true  |
      | true     | true      | 0     | true  | true  |

  Scenario Outline: The first 0.4 seconds of a death run at 0.3 of the speed
    When I run "pace_time" with:
      | status   | status_time   |
      | <status> | <status_time> |
    Then the output is "pace":
      | pace   |
      | <pace> |

    Examples:
      | status  | status_time | pace |
      | dead    | 0           | 0.3  |
      | dead    | 0.39        | 0.3  |
      | dead    | 0.4         | 1    |
      | playing | 0           | 1    |
      | escaped | 0.1         | 1    |

  Scenario: A moment must be playing, dead or escaped
    When I run "pace_time" with:
      | status | status_time |
      | won    | 0           |
    Then the input is rejected by "enum" of "status"

  Scenario: The wanderer comes back after 1.2 seconds of death
    When I run "return_from_death" with:
      | status | status_time |
      | dead   | 1.25        |
    Then the output is "respawn"

  Scenario Outline: The wanderer waits until then
    When I run "return_from_death" with:
      | status   | status_time   |
      | <status> | <status_time> |
    Then the output is "wait"

    Examples:
      | status  | status_time |
      | dead    | 1.2         |
      | playing | 5           |
      | escaped | 5           |
