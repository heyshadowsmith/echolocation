Feature: Hollow walls, echo stones and chime locks

  Scenario Outline: A clap or a pebble breaks a hollow wall that its ripple reaches
    When I run "break_wall" with:
      | verb   | radius | distance   |
      | <verb> | 300    | <distance> |
    Then the output is "breaks"

    Examples:
      | verb   | distance |
      | clap   | 120      |
      | pebble | 300      |

  Scenario Outline: Another sound, or a ripple that falls short, leaves a hollow wall standing
    When I run "break_wall" with:
      | verb   | radius | distance   |
      | <verb> | 300    | <distance> |
    Then the output is "holds"

    Examples:
      | verb     | distance |
      | clap     | 301      |
      | tap      | 20       |
      | footstep | 0        |

  Scenario Outline: A wall request that breaks a rule is rejected
    When I run "break_wall" with:
      | verb   | radius | distance   |
      | <verb> | 300    | <distance> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | verb  | distance |
      | enum    | sound_verb | shout | 10       |
      | minimum | distance   | clap  | -1       |

  Scenario Outline: A living wanderer finds an echo stone that it touches, and it stays found
    When I run "touch_stone" with:
      | found   | touching   | alive   |
      | <found> | <touching> | <alive> |
    Then the output is "found"

    Examples:
      | found | touching | alive |
      | false | true     | true  |
      | true  | false    | false |

  Scenario Outline: A stone that nobody alive touches stays hidden
    When I run "touch_stone" with:
      | found | touching   | alive   |
      | false | <touching> | <alive> |
    Then the output is "hidden"

    Examples:
      | touching | alive |
      | false    | true  |
      | true     | false |

  Scenario: The right bell moves a chime lock on
    When I run "try_lock" with:
      | expected | struck | progress | length |
      | 2        | 2      | 0        | 3      |
    Then the output is "advances":
      | progress |
      | 1        |

  Scenario: The last right bell opens a chime lock
    When I run "try_lock" with:
      | expected | struck | progress | length |
      | 0        | 0      | 2        | 3      |
    Then the output is "opens"

  Scenario: A wrong bell starts the order again
    When I run "try_lock" with:
      | expected | struck | progress | length |
      | 1        | 2      | 2        | 3      |
    Then the output is "resets":
      | progress |
      | 0        |

  Scenario: A lock cannot be past the end of its order
    When I run "try_lock" with:
      | expected | struck | progress | length |
      | 0        | 0      | 3        | 3      |
    Then the input is rejected by "progress_is_short_of_the_end" of "lock_request"

  Scenario: A closed lock shows its order when a wanderer enters
    When I run "show_lock" with:
      | entered | shown | open  |
      | true    | false | false |
    Then the output is "show"

  Scenario Outline: A lock does not show its order again, outside, or when open
    When I run "show_lock" with:
      | entered   | shown   | open   |
      | <entered> | <shown> | <open> |
    Then the output is "wait"

    Examples:
      | entered | shown | open  |
      | false   | false | false |
      | true    | true  | false |
      | true    | false | true  |
