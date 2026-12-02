Feature: Rest the arm, ring a chime and show a thing

  Scenario: The arm rests after a throw
    When I run "cool_arm" with:
      | thrown | cooldown | dt   |
      | true   | 0        | 0.25 |
    Then the output is "arm"

  Scenario: The rest counts down to 0
    When I run "cool_arm" with:
      | thrown | cooldown | dt   |
      | false  | 0.2      | 0.25 |
    Then the output is "arm":
      | cooldown |
      | 0        |

  Scenario: A ringing chime pulses when its pulse time comes
    When I run "ring_chime" with:
      | remaining | pulse_timer | dt   |
      | 8         | 0           | 0.25 |
    Then the output is "chime":
      | remaining | pulses |
      | 7.75      | true   |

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

  Scenario: A wave shows a thing
    When I run "reveal" with:
      | touched | revealed | dt   |
      | true    | 0        | 0.25 |
    Then the output is "shown"

  Scenario: A shown thing fades to 0
    When I run "reveal" with:
      | touched | revealed | dt   |
      | false   | 0.2      | 0.25 |
    Then the output is "shown":
      | revealed |
      | 0        |
