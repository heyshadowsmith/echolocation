Feature: Steer the run

  Scenario: The run speeds up on the ground by 2600 pixels per second in each second
    When I run "steer" with:
      | direction | grounded | speed | locked | dt  |
      | 1         | true     | 0     | false  | 0.05 |
    Then the output is "run":
      | speed |
      | 130   |

  Scenario: The run does not pass 230 pixels per second
    When I run "steer" with:
      | direction | grounded | speed | locked | dt   |
      | 1         | true     | 200   | false  | 0.05 |
    Then the output is "run":
      | speed |
      | 230   |

  Scenario: The run slows down in the air by 1500 pixels per second in each second
    When I run "steer" with:
      | direction | grounded | speed | locked | dt  |
      | 0         | false    | 230   | false  | 0.1 |
    Then the output is "run":
      | speed |
      | 80    |

  Scenario: A wall kick holds its course
    When I run "steer" with:
      | direction | grounded | speed | locked | dt   |
      | 1         | false    | -270  | true   | 0.02 |
    Then the output is "locked_run":
      | speed |
      | -270  |

  Scenario: A steer request needs each value
    When I run "steer" with:
      | direction | speed |
      | 1         | 0     |
    Then the input is rejected by "required" of "steer_request"

  Scenario Outline: A run needs a speed
    When I check a "<definition>" with:
      | speed |
      |       |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition |
      | run        |
      | locked_run |
