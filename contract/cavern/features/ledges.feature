Feature: Crumble a ledge

  Scenario: A whole ledge cracks under the player
    When I run "crumble_ledge" with:
      | state | standing | blocked | timer | dt   |
      | whole | true     | true    | 0     | 0.25 |
    Then the output is "ledge":
      | state    | timer | cracked | collapsed | restored |
      | cracking | 0.55  | true    | false     | false    |

  Scenario: A whole ledge with no one on it stays
    When I run "crumble_ledge" with:
      | state | standing | blocked | timer | dt   |
      | whole | false    | false   | 0     | 0.25 |
    Then the output is "ledge":
      | state | timer | cracked | collapsed | restored |
      | whole | 0     | false   | false     | false    |

  Scenario: A cracking ledge counts down
    When I run "crumble_ledge" with:
      | state    | standing | blocked | timer | dt   |
      | cracking | false    | false   | 0.5   | 0.25 |
    Then the output is "ledge":
      | state    | timer | cracked | collapsed | restored |
      | cracking | 0.25  | false   | false     | false    |

  Scenario: A cracking ledge falls when its time is over
    When I run "crumble_ledge" with:
      | state    | standing | blocked | timer | dt   |
      | cracking | true     | true    | 0.25  | 0.25 |
    Then the output is "ledge":
      | state  | timer | cracked | collapsed | restored |
      | fallen | 3.5   | false   | true      | false    |

  Scenario: A fallen ledge stays down while its time lasts
    When I run "crumble_ledge" with:
      | state  | standing | blocked | timer | dt   |
      | fallen | false    | false   | 1     | 0.25 |
    Then the output is "ledge":
      | state  | timer | cracked | collapsed | restored |
      | fallen | 0.75  | false   | false     | false    |

  Scenario: A fallen ledge waits while the player is in its place
    When I run "crumble_ledge" with:
      | state  | standing | blocked | timer | dt   |
      | fallen | false    | true    | 0     | 0.25 |
    Then the output is "ledge":
      | state  | timer | cracked | collapsed | restored |
      | fallen | -0.25 | false   | false     | false    |

  Scenario: A fallen ledge comes back when its time is over and its place is free
    When I run "crumble_ledge" with:
      | state  | standing | blocked | timer | dt   |
      | fallen | false    | false   | 0.25  | 0.25 |
    Then the output is "ledge":
      | state | timer | cracked | collapsed | restored |
      | whole | 0     | false   | false     | true     |

  Scenario Outline: A ledge request that breaks a rule is rejected
    When I run "crumble_ledge" with:
      | state   | standing | blocked | timer | dt   |
      | <state> | false    | false   | 0     | <dt> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition  | state  | dt   |
      | enum             | ledge_state | melted | 0.1  |
      | exclusiveMinimum | step        | whole  | 0    |
      | maximum          | step        | whole  | 0.26 |

  Scenario: A ledge request needs each value
    When I run "crumble_ledge" with:
      | state |
      | whole |
    Then the input is rejected by "required" of "ledge_request"

  Scenario: A ledge needs each value
    When I check a "ledge" with:
      | state | timer |
      | whole | 0     |
    Then the value is rejected by "required" of "ledge"
