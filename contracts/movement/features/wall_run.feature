Feature: Run up a wall

  Scenario Outline: A wanderer that runs fast into a wall runs up it a little
    When I run "run_up_wall" with:
      | wall   | pushing   | speed | fast | used  | fall_speed |
      | <wall> | <pushing> | 230   | 200  | false | 0          |
    Then the output is "wall_run"

    Examples:
      | wall | pushing |
      | 1    | 1       |
      | -1   | -1      |

  Scenario: The lowest speed of a wall run is enough
    When I run "run_up_wall" with:
      | wall | pushing | speed | fast | used  | fall_speed |
      | 1    | 1       | 200   | 200  | false | 0          |
    Then the output is "wall_run"

  Scenario Outline: A slow run, a push away, no wall or a second run keeps the fall
    When I run "run_up_wall" with:
      | wall   | pushing   | speed   | fast | used   | fall_speed |
      | <wall> | <pushing> | <speed> | 200  | <used> | 40         |
    Then the output is "no_wall_run":
      | fall_speed |
      | 40         |

    Examples:
      | wall | pushing | speed | used  |
      | 1    | 1       | 199   | false |
      | 1    | -1      | 230   | false |
      | 1    | 0       | 230   | false |
      | 0    | 0       | 230   | false |
      | 1    | 1       | 230   | true  |
