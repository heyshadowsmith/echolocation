Feature: Move a wall spider

  Scenario: A spider crawls along its wall
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | timer | dt   |
      | crawl | 300 | 1   | 200   | 480   | 300      | 0     | 0.25 |
    Then the output is "crawl_step":
      | y     | dir |
      | 309.5 | 1   |

  Scenario: A spider turns at the bottom of its wall
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | timer | dt   |
      | crawl | 479 | 1   | 200   | 480   | 300      | 0     | 0.25 |
    Then the output is "crawl_step":
      | y   | dir |
      | 480 | -1  |

  Scenario: A spider turns at the top of its wall
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | timer | dt   |
      | crawl | 201 | -1  | 200   | 480   | 300      | 0     | 0.25 |
    Then the output is "crawl_step":
      | y   | dir |
      | 200 | 1   |

  Scenario: A spider rushes toward the height of a sound
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | timer | dt  |
      | rush | 300 | 1   | 200   | 480   | 200      | 0     | 0.1 |
    Then the output is "rush_step":
      | y   | dir |
      | 274 | -1  |

  Scenario: A spider one stride from the sound arrives and waits
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | timer | dt  |
      | rush | 300 | 1   | 200   | 480   | 326      | 0     | 0.1 |
    Then the output is "lurk":
      | y   | timer |
      | 326 | 1.4   |

  Scenario: A wait goes on while its time lasts
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | timer | dt   |
      | wait | 300 | 1   | 200   | 480   | 300      | 1     | 0.25 |
    Then the output is "wait_step":
      | timer |
      | 0.75  |

  Scenario: A wait ends when its time is over
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | timer | dt   |
      | wait | 300 | 1   | 200   | 480   | 300      | 0.25  | 0.25 |
    Then the output is "resume":
      | y   |
      | 300 |

  Scenario: A spider move needs a known mode
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | timer | dt  |
      | sleep | 300 | 1   | 200   | 480   | 300      | 0     | 0.1 |
    Then the input is rejected by "enum" of "spider_mode"

  Scenario: A spider move needs each value
    When I run "move_spider" with:
      | mode  | y   |
      | crawl | 300 |
    Then the input is rejected by "required" of "spider_move"

  Scenario Outline: Each move of a spider needs its values
    When I check a "<definition>" with:
      | <property> |
      |            |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition | property |
      | crawl_step | y        |
      | rush_step  | dir      |
      | lurk       | timer    |
      | wait_step  | timer    |
      | resume     | y        |

  Scenario: A spider rushes to the height of the sound
    When I run "alert_spider" with:
      | y   | min_y | max_y | target_y |
      | 300 | 200   | 480   | 350      |
    Then the output is "rush_order":
      | target_y |
      | 350      |

  Scenario: A spider rushes no farther than the end of its wall
    When I run "alert_spider" with:
      | y   | min_y | max_y | target_y |
      | 300 | 200   | 480   | 9999     |
    Then the output is "rush_order":
      | target_y |
      | 480      |

  Scenario: A rush request needs each value
    When I run "alert_spider" with:
      | y   |
      | 300 |
    Then the input is rejected by "required" of "rush_request"

  Scenario: A rush order names its target
    When I check a "rush_order" with:
      | target_y |
      |          |
    Then the value is rejected by "required" of "rush_order"
