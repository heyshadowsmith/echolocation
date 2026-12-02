Feature: Steer the run

  Scenario: The run speeds up on the ground
    When I run "steer" with:
      | direction | grounded | speed | locked | dt   |
      | 1         | true     | 0     | false  | 0.05 |
    Then the output is "run"

  Scenario: The run speeds up toward the way of the key
    When I run "steer" with:
      | direction | grounded | speed | locked | dt   |
      | 1         | true     | 200   | false  | 0.05 |
    Then the output is "run"

  Scenario: The run slows down in the air with no key
    When I run "steer" with:
      | direction | grounded | speed | locked | dt  |
      | 0         | false    | 230   | false  | 0.1 |
    Then the output is "run"

  Scenario: A wall kick holds its course
    When I run "steer" with:
      | direction | grounded | speed | locked | dt   |
      | 1         | false    | -270  | true   | 0.02 |
    Then the output is "locked_run":
      | speed |
      | -270  |
