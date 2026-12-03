Feature: Share what happens, and end a level together

  Scenario Outline: A pose or the cavern is shared when its time has come
    When I run "pace_share" with:
      | since   | every |
      | <since> | 0.05  |
    Then the output is "send":
      | since |
      | 0     |

    Examples:
      | since |
      | 0.05  |
      | 0.25  |

  Scenario Outline: Before then, it waits
    When I run "pace_share" with:
      | since   | every |
      | <since> | 0.05  |
    Then the output is "hold":
      | since   |
      | <since> |

    Examples:
      | since |
      | 0.049 |
      | 0     |

  Scenario Outline: A share request needs times that are not negative
    When I run "pace_share" with:
      | since   | every   |
      | <since> | <every> |
    Then the input is rejected by "minimum" of "seconds"

    Examples:
      | since | every |
      | -1    | 0.05  |
      | 0     | -1    |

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

  Scenario Outline: The level ends when each living partner who is here is at the threshold
    When I run "finish_level" with:
      | home | partners   |
      | true | <partners> |
    Then the output is "finished"

    Examples:
      | partners                                                                                                                                        |
      | []                                                                                                                                              |
      | [{"present": true, "alive": true, "home": true}]                                                                                                |
      | [{"present": true, "alive": true, "home": true}, {"present": false, "alive": true, "home": false}, {"present": true, "alive": false, "home": false}] |

  Scenario Outline: Until then, the level goes on
    When I run "finish_level" with:
      | home   | partners   |
      | <home> | <partners> |
    Then the output is "waiting"

    Examples:
      | home  | partners                                                                                           |
      | true  | [{"present": true, "alive": true, "home": true}, {"present": true, "alive": true, "home": false}] |
      | false | [{"present": true, "alive": true, "home": true}]                                                   |

  Scenario: A room has no more than three partners of a wanderer
    When I run "finish_level" with:
      | home | partners |
      | true | [{"present": true, "alive": true, "home": true}, {"present": true, "alive": true, "home": true}, {"present": true, "alive": true, "home": true}, {"present": true, "alive": true, "home": true}] |
    Then the input is rejected by "maxItems" of "fellows"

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
