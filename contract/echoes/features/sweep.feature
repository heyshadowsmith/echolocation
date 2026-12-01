Feature: Draw the whole cave at the threshold

  Scenario Outline: The last ink reaches the farthest surface in 2 seconds, never slower than a sound
    When I run "sweep_cave" with:
      | farthest   |
      | <farthest> |
    Then the output is "sweep":
      | speed   | lasts |
      | <speed> | 3600  |

    Examples:
      | farthest | speed |
      | 5000     | 2500  |
      | 1440     | 720   |
      | 1442     | 721   |
      | 0        | 720   |

  Scenario: The farthest surface is never a negative distance
    When I run "sweep_cave" with:
      | farthest |
      | -1       |
    Then the input is rejected by "minimum" of "distance"

  Scenario: A sweep request needs the farthest surface
    When I run "sweep_cave" with:
      | farthest |
      |          |
    Then the input is rejected by "required" of "sweep_request"

  Scenario: A sweep needs its speed and how long it stays
    When I check a "sweep" with:
      | speed |
      | 720   |
    Then the value is rejected by "required" of "sweep"

  Scenario: A sweep must move
    When I check a "sweep" with:
      | speed | lasts |
      | 0     | 3600  |
    Then the value is rejected by "exclusiveMinimum" of "speed"
