Feature: Share what happens, and end a level together

  Scenario Outline: A pose and the cavern are shared every 0.05 seconds
    When I run "pace_share" with:
      | kind   | since   |
      | <kind> | <since> |
    Then the output is "send":
      | since |
      | 0     |

    Examples:
      | kind  | since |
      | pose  | 0.05  |
      | world | 0.25  |

  Scenario Outline: Before then, they wait
    When I run "pace_share" with:
      | kind   | since   |
      | <kind> | <since> |
    Then the output is "hold":
      | since   |
      | <since> |

    Examples:
      | kind  | since |
      | pose  | 0.049 |
      | world | 0     |

  Scenario: A share must be a pose or the cavern
    When I run "pace_share" with:
      | kind  | since |
      | sound | 1     |
    Then the input is rejected by "enum" of "share_kind"

  Scenario: The time since a share is never negative
    When I run "pace_share" with:
      | kind | since |
      | pose | -1    |
    Then the input is rejected by "minimum" of "seconds"

  Scenario: The guest takes a newer snapshot of its level
    When I run "accept_world" with:
      | last | seq | same_level |
      | 4    | 5   | true       |
    Then the output is "newer"

  Scenario Outline: The guest leaves a snapshot that came late, or one of another level
    When I run "accept_world" with:
      | last | seq   | same_level   |
      | 4    | <seq> | <same_level> |
    Then the output is "stale"

    Examples:
      | seq | same_level |
      | 4   | true       |
      | 3   | true       |
      | 9   | false      |

  Scenario: A snapshot number is never negative
    When I run "accept_world" with:
      | last | seq | same_level |
      | 0    | -1  | true       |
    Then the input is rejected by "minimum" of "sequence"

  Scenario: A partner who sent a message less than 4 seconds ago is here
    When I run "hear_partner" with:
      | silent_for |
      | 3.99       |
    Then the output is "present"

  Scenario: A partner silent for 4 seconds is gone
    When I run "hear_partner" with:
      | silent_for |
      | 4          |
    Then the output is "lost"

  Scenario: A sound of this device goes to the partner
    When I run "forward_sound" with:
      | heard |
      | false |
    Then the output is "forward"

  Scenario: A sound from the partner does not go back
    When I run "forward_sound" with:
      | heard |
      | true  |
    Then the output is "keep"

  Scenario Outline: The level ends when both are at the threshold, or the partner is gone
    When I run "finish_level" with:
      | home | partner_home   | partner_present   |
      | true | <partner_home> | <partner_present> |
    Then the output is "finished"

    Examples:
      | partner_home | partner_present |
      | true         | true            |
      | false        | false           |

  Scenario Outline: Until then, the level goes on
    When I run "finish_level" with:
      | home   | partner_home   | partner_present |
      | <home> | <partner_home> | true            |
    Then the output is "waiting"

    Examples:
      | home  | partner_home |
      | true  | false        |
      | false | true         |

  Scenario: This device follows the partner to a deeper cavern
    When I run "follow_level" with:
      | ours | theirs | won   |
      | 2    | 3      | false |
    Then the output is "go_deeper":
      | depth |
      | 3     |

  Scenario: This device ends a Random cavern with the partner
    When I run "follow_level" with:
      | ours | theirs | won  |
      | 4    | 4      | true |
    Then the output is "end_together"

  Scenario Outline: A depth that this device reached already changes nothing
    When I run "follow_level" with:
      | ours | theirs   | won   |
      | 3    | <theirs> | false |
    Then the output is "stay":
      | depth |
      | 3     |

    Examples:
      | theirs |
      | 3      |
      | 2      |

  Scenario: A depth is 1 or more
    When I run "follow_level" with:
      | ours | theirs | won   |
      | 0    | 1      | false |
    Then the input is rejected by "minimum" of "depth"
