Feature: Move an Acoustophobe

  Scenario: A hunter on patrol walks along its beat
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt  |
      | patrol | 100 | 34 | 50    | 300   | 1   | 100      | 54     | 0     | 0.2 |
    Then the output is "patrol_step":
      | dir |
      | 1   |

  Scenario: A hunter on patrol turns at the end of its beat
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt  |
      | patrol | 260 | 34 | 50    | 300   | 1   | 100      | 54     | 0     | 0.2 |
    Then the output is "patrol_step":
      | x   | dir |
      | 266 | -1  |

  Scenario: A hunter on patrol turns at the start of its beat
    When I run "move_hunter" with:
      | mode   | x  | w  | min_x | max_x | dir | target_x | stride | timer | dt  |
      | patrol | 55 | 34 | 50    | 300   | -1  | 100      | 54     | 0     | 0.2 |
    Then the output is "patrol_step":
      | x  | dir |
      | 50 | 1   |

  Scenario: A charging hunter sprints toward the sound
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt  |
      | charge | 100 | 34 | 50    | 300   | 1   | 50       | 27     | 0     | 0.1 |
    Then the output is "charge_step":
      | x  | dir |
      | 73 | -1  |

  Scenario: A charging hunter one stride from the sound arrives and searches
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt  |
      | charge | 100 | 34 | 50    | 300   | 1   | 127      | 27     | 0     | 0.1 |
    Then the output is "arrival":
      | x   |
      | 127 |

  Scenario: A search goes on while its time lasts
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt   |
      | search | 100 | 34 | 50    | 300   | 1   | 100      | 67.5   | 1     | 0.25 |
    Then the output is "search_step":
      | timer |
      | 0.75  |

  Scenario: A search ends when its time is over
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt   |
      | search | 100 | 34 | 50    | 300   | 1   | 100      | 67.5   | 0.25  | 0.25 |
    Then the output is "calm":
      | x   |
      | 100 |

  Scenario Outline: A hunter move that breaks a rule is rejected
    When I run "move_hunter" with:
      | mode   | x   | w   | min_x | max_x | dir   | target_x | stride | timer   | dt   |
      | <mode> | 100 | <w> | 50    | 300   | <dir> | 100      | 54     | <timer> | <dt> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition  | mode   | w  | dir | timer | dt   |
      | enum             | hunter_mode | sleep  | 34 | 1   | 0     | 0.1  |
      | exclusiveMinimum | size        | patrol | 0  | 1   | 0     | 0.1  |
      | minimum          | heading     | patrol | 34 | -2  | 0     | 0.1  |
      | maximum          | heading     | patrol | 34 | 2   | 0     | 0.1  |
      | not_still        | heading     | patrol | 34 | 0   | 0     | 0.1  |
      | minimum          | seconds     | patrol | 34 | 1   | -1    | 0.1  |
      | exclusiveMinimum | step        | patrol | 34 | 1   | 0     | 0    |
      | maximum          | step        | patrol | 34 | 1   | 0     | 0.26 |

  Scenario: A stride is never negative
    When I run "move_hunter" with:
      | mode   | x   | w  | min_x | max_x | dir | target_x | stride | timer | dt  |
      | charge | 100 | 34 | 50    | 300   | 1   | 200      | -1     | 0     | 0.1 |
    Then the input is rejected by "minimum" of "stride"

  Scenario: A hunter charges the origin of the sound
    When I run "alert_hunter" with:
      | x   | w  | min_x | max_x | target_x |
      | 100 | 34 | 50    | 300   | 200      |
    Then the output is "charge_order":
      | target_x |
      | 183      |

  Scenario: A hunter charges no farther than the end of its beat
    When I run "alert_hunter" with:
      | x   | w  | min_x | max_x | target_x |
      | 100 | 34 | 50    | 300   | 1000     |
    Then the output is "charge_order":
      | target_x |
      | 266      |
