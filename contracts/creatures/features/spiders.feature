Feature: Move a wall spider

  Scenario: A spider crawls along its wall
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | stride | timer | dt   |
      | crawl | 300 | 1   | 200   | 480   | 300      | 65     | 0     | 0.25 |
    Then the output is "crawl_step":
      | dir |
      | 1   |

  Scenario: A spider turns at the bottom of its wall
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | stride | timer | dt   |
      | crawl | 479 | 1   | 200   | 480   | 300      | 65     | 0     | 0.25 |
    Then the output is "crawl_step":
      | y   | dir |
      | 480 | -1  |

  Scenario: A spider turns at the top of its wall
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | stride | timer | dt   |
      | crawl | 201 | -1  | 200   | 480   | 300      | 65     | 0     | 0.25 |
    Then the output is "crawl_step":
      | y   | dir |
      | 200 | 1   |

  Scenario: A spider rushes toward the height of a sound
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | stride | timer | dt  |
      | rush | 300 | 1   | 200   | 480   | 200      | 26     | 0     | 0.1 |
    Then the output is "rush_step":
      | y   | dir |
      | 274 | -1  |

  Scenario: A spider one stride from the sound arrives and waits
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | stride | timer | dt  |
      | rush | 300 | 1   | 200   | 480   | 326      | 26     | 0     | 0.1 |
    Then the output is "lurk":
      | y   |
      | 326 |

  Scenario: A wait goes on while its time lasts
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | stride | timer | dt   |
      | wait | 300 | 1   | 200   | 480   | 300      | 65     | 1     | 0.25 |
    Then the output is "wait_step":
      | timer |
      | 0.75  |

  Scenario: A wait ends when its time is over
    When I run "move_spider" with:
      | mode | y   | dir | min_y | max_y | target_y | stride | timer | dt   |
      | wait | 300 | 1   | 200   | 480   | 300      | 65     | 0.25  | 0.25 |
    Then the output is "resume":
      | y   |
      | 300 |

  Scenario: A spider move needs a known mode
    When I run "move_spider" with:
      | mode  | y   | dir | min_y | max_y | target_y | stride | timer | dt  |
      | sleep | 300 | 1   | 200   | 480   | 300      | 26     | 0     | 0.1 |
    Then the input is rejected by "enum" of "spider_mode"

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
