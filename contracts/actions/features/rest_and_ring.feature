Feature: Rest the arm, ring a chime and show a thing

  Scenario: The arm rests 0.45 seconds after a throw
    When I run "cool_arm" with:
      | thrown | cooldown | dt   |
      | true   | 0        | 0.25 |
    Then the output is "arm":
      | cooldown |
      | 0.45     |

  Scenario: The rest counts down to 0
    When I run "cool_arm" with:
      | thrown | cooldown | dt   |
      | false  | 0.2      | 0.25 |
    Then the output is "arm":
      | cooldown |
      | 0        |

  Scenario: An arm request needs each value
    When I run "cool_arm" with:
      | thrown |
      | true   |
    Then the input is rejected by "required" of "arm_request"

  Scenario: An arm needs its rest
    When I check an "arm" with:
      | cooldown |
      |          |
    Then the value is rejected by "required" of "arm"

  Scenario: A ringing chime pulses when its pulse time comes, and waits 0.9 seconds
    When I run "ring_chime" with:
      | remaining | pulse_timer | dt   |
      | 8         | 0           | 0.25 |
    Then the output is "chime":
      | remaining | pulse_timer | pulses |
      | 7.75      | 0.9         | true   |

  Scenario: A ringing chime waits between pulses
    When I run "ring_chime" with:
      | remaining | pulse_timer | dt   |
      | 4         | 0.75        | 0.25 |
    Then the output is "chime":
      | remaining | pulse_timer | pulses |
      | 3.75      | 0.5         | false  |

  Scenario: A silent chime does not pulse
    When I run "ring_chime" with:
      | remaining | pulse_timer | dt   |
      | 0         | 0.5         | 0.25 |
    Then the output is "chime":
      | remaining | pulse_timer | pulses |
      | 0         | 0           | false  |

  Scenario: A chime request needs each value
    When I run "ring_chime" with:
      | remaining |
      | 8         |
    Then the input is rejected by "required" of "chime_request"

  Scenario: A chime needs each value
    When I check a "chime" with:
      | remaining | pulse_timer |
      | 1         | 1           |
    Then the value is rejected by "required" of "chime"

  Scenario: A wave shows a thing for 1.3 seconds
    When I run "reveal" with:
      | touched | revealed | dt   |
      | true    | 0        | 0.25 |
    Then the output is "shown":
      | revealed |
      | 1.3      |

  Scenario: A shown thing fades to 0
    When I run "reveal" with:
      | touched | revealed | dt   |
      | false   | 0.2      | 0.25 |
    Then the output is "shown":
      | revealed |
      | 0        |

  Scenario: A reveal request needs each value
    When I run "reveal" with:
      | touched |
      | true    |
    Then the input is rejected by "required" of "reveal_request"

  Scenario: A shown thing needs its time
    When I check a "shown" with:
      | revealed |
      |          |
    Then the value is rejected by "required" of "shown"
