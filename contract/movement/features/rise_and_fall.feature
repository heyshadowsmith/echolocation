Feature: Cut a rise, cling, fall and land

  Scenario: A release while the wanderer rises cuts the rise
    When I run "cut_jump" with:
      | held  | rise_speed | flapped |
      | false | -400       | false   |
    Then the output is "speed_change":
      | factor |
      | 0.45   |

  Scenario Outline: The rise stays when the key is held, the wanderer falls, or it flapped
    When I run "cut_jump" with:
      | held   | rise_speed   | flapped   |
      | <held> | <rise_speed> | <flapped> |
    Then the output is "speed_change":
      | factor |
      | 1      |

    Examples:
      | held  | rise_speed | flapped |
      | true  | -400       | false   |
      | false | 0          | false   |
      | false | -400       | true    |

  Scenario: A cut request needs each value
    When I run "cut_jump" with:
      | held |
      | true |
    Then the input is rejected by "required" of "cut_request"

  Scenario: A speed change needs a factor
    When I check a "speed_change" with:
      | factor |
      |        |
    Then the value is rejected by "required" of "speed_change"

  Scenario: A fast fall into a wall grips it and slides slowly
    When I run "grip_wall" with:
      | wall | pushing | grounded | fall_speed | clinging |
      | 1    | 1       | false    | 600        | false    |
    Then the output is "cling":
      | slide | wall |
      | 60    | 1    |

  Scenario: A cling keeps a slow slide slow
    When I run "grip_wall" with:
      | wall | pushing | grounded | fall_speed | clinging |
      | -1   | -1      | false    | 20         | true     |
    Then the output is "cling":
      | slide | wall |
      | 20    | -1   |

  Scenario Outline: The wanderer does not grip without a push into a wall while it falls
    When I run "grip_wall" with:
      | wall   | pushing   | grounded   | fall_speed   | clinging   |
      | <wall> | <pushing> | <grounded> | <fall_speed> | <clinging> |
    Then the output is "let_go":
      | fall_speed   |
      | <fall_speed> |

    Examples:
      | wall | pushing | grounded | fall_speed | clinging |
      | 1    | 0       | false    | 600        | false    |
      | 0    | 1       | false    | 600        | false    |
      | 1    | 1       | true     | 600        | false    |
      | 1    | 1       | false    | -50        | true     |
      | 1    | 1       | false    | 100        | false    |

  Scenario Outline: A grip request that breaks a rule is rejected
    When I run "grip_wall" with:
      | wall   | pushing   | grounded | fall_speed | clinging |
      | <wall> | <pushing> | false    | 600        | false    |
    Then the input is rejected by "<rule>" of "side"

    Examples:
      | rule    | wall | pushing |
      | minimum | -2   | 0       |
      | maximum | 0    | 2       |

  Scenario: A grip request needs each value
    When I run "grip_wall" with:
      | wall | pushing |
      | 1    | 1       |
    Then the input is rejected by "required" of "grip_request"

  Scenario Outline: A cling and a release need their values
    When I check a "<definition>" with:
      | <property> |
      |            |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition | property   |
      | cling      | slide      |
      | let_go     | fall_speed |

  Scenario: Gravity adds 2100 pixels per second in each second
    When I run "fall" with:
      | fall_speed | dt  |
      | 100        | 0.1 |
    Then the output is "falling":
      | fall_speed |
      | 310        |

  Scenario: The fall stops growing at 1300 pixels per second
    When I run "fall" with:
      | fall_speed | dt   |
      | 1290       | 0.05 |
    Then the output is "falling":
      | fall_speed |
      | 1300       |

  Scenario Outline: A fall request needs a step that is in range
    When I run "fall" with:
      | fall_speed | dt   |
      | 0          | <dt> |
    Then the input is rejected by "<rule>" of "step"

    Examples:
      | rule             | dt   |
      | exclusiveMinimum | 0    |
      | maximum          | 0.26 |

  Scenario: A fall request needs each value
    When I run "fall" with:
      | dt   |
      | 0.01 |
    Then the input is rejected by "required" of "fall_request"

  Scenario: A fall needs a speed
    When I check a "falling" with:
      | fall_speed |
      |            |
    Then the value is rejected by "required" of "falling"

  Scenario: A hard landing makes a sound that grows with the fall
    When I run "land" with:
      | landed | fall_speed |
      | true   | 750        |
    Then the output is "thud":
      | intensity |
      | 0.5       |

  Scenario: The fastest landing has the full force
    When I run "land" with:
      | landed | fall_speed |
      | true   | 1300       |
    Then the output is "thud":
      | intensity |
      | 1         |

  Scenario Outline: A slow landing, or no landing, makes no sound
    When I run "land" with:
      | landed   | fall_speed   |
      | <landed> | <fall_speed> |
    Then the output is "soft_landing":
      | fall_speed   |
      | <fall_speed> |

    Examples:
      | landed | fall_speed |
      | true   | 200        |
      | false  | 900        |

  Scenario: A landing request needs each value
    When I run "land" with:
      | landed |
      | true   |
    Then the input is rejected by "required" of "landing_request"

  Scenario Outline: A thud needs a force from 0 to 1
    When I check a "thud" with:
      | intensity   |
      | <intensity> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | intensity |
      | minimum  | loudness   | -0.1      |
      | maximum  | loudness   | 1.1       |
      | required | thud       |           |

  Scenario: A soft landing names the fall
    When I check a "soft_landing" with:
      | fall_speed |
      |            |
    Then the value is rejected by "required" of "soft_landing"
