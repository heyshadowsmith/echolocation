Feature: Draw the whole cave at the threshold

  Scenario Outline: The last ink reaches the farthest surface, never slower than a sound
    When I run "sweep_cave" with:
      | farthest   |
      | <farthest> |
    Then the output is "sweep"

    Examples:
      | farthest |
      | 5000     |
      | 1440     |
      | 1442     |
      | 0        |

  Scenario: The farthest surface is never a negative distance
    When I run "sweep_cave" with:
      | farthest |
      | -1       |
    Then the input is rejected by "minimum" of "distance"

  Scenario: A sweep must move
    When I check a "sweep" with:
      | speed | lasts |
      | 0     | 3600  |
    Then the value is rejected by "exclusiveMinimum" of "speed"
