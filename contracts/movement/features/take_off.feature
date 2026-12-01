Feature: Take off with the jump key

  Scenario: A buffered press on the ground jumps
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | true     | 0.12   | 0.09   | true    | false   | 0    | false    | 0          |
    Then the output is "jump":
      | rise |
      | -700 |

  Scenario: A press just after the wanderer leaves a ledge still jumps
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | false    | 0.12   | 0.01   | true    | false   | 0    | false    | 50         |
    Then the output is "jump":
      | rise |
      | -700 |

  Scenario: A press beside a wall while the wanderer falls fast kicks off it
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | false    | 0.12   | 0      | true    | true    | 1    | false    | 101        |
    Then the output is "wall_kick":
      | rise | push | lock |
      | -620 | -270 | 0.2  |

  Scenario: A press while the wanderer clings to a left wall kicks to the right
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | false    | 0.12   | 0      | true    | false   | -1   | true     | 20         |
    Then the output is "wall_kick":
      | rise | push | lock |
      | -620 | 270  | 0.2  |

  Scenario: A press beside a wall at exactly 100 pixels per second flaps, not kicks
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | false    | 0.12   | 0      | true    | false   | 1    | false    | 100        |
    Then the output is "flap":
      | rise |
      | -540 |

  Scenario: A press in the open air flaps once
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | false    | 0.12   | 0      | true    | false   | 0    | false    | -300       |
    Then the output is "flap":
      | rise |
      | -540 |

  Scenario: A second press in the air does nothing after the flap
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | false    | 0.12   | 0      | true    | true    | 0    | false    | 300        |
    Then the output is "no_take_off":
      | fall_speed |
      | 300        |

  Scenario: No press does nothing
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed | flapped | wall | clinging | fall_speed |
      | true     | 0      | 0.09   | false   | false   | 0    | false    | 0          |
    Then the output is "no_take_off":
      | fall_speed |
      | 0          |

  Scenario Outline: A take off request that breaks a rule is rejected
    When I run "take_off" with:
      | grounded | buffer   | coyote   | pressed | flapped | wall   | clinging | fall_speed |
      | false    | <buffer> | <coyote> | true    | false   | <wall> | false    | 0          |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | buffer | coyote | wall |
      | minimum  | seconds    | -0.1   | 0      | 0    |
      | minimum  | seconds    | 0      | -0.1   | 0    |
      | minimum  | side       | 0      | 0      | -2   |
      | maximum  | side       | 0      | 0      | 2    |

  Scenario: A take off request needs each state
    When I run "take_off" with:
      | grounded | buffer | coyote | pressed |
      | true     | 0      | 0      | true    |
    Then the input is rejected by "required" of "take_off_request"

  Scenario Outline: Each kind of take off needs its values
    When I check a "<definition>" with:
      | <property> |
      |            |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition  | property   |
      | jump        | rise       |
      | wall_kick   | lock       |
      | flap        | rise       |
      | no_take_off | fall_speed |
