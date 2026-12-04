Feature: Hollow walls and echo stones

  Scenario Outline: Only a pebble breaks a hollow wall that its ripple reaches
    When I run "break_wall" with:
      | verb   | radius | distance   |
      | <verb> | 300    | <distance> |
    Then the output is "breaks"

    Examples:
      | verb   | distance |
      | pebble | 0        |
      | pebble | 300      |

  Scenario Outline: A yell, another sound, or a ripple that falls short, leaves a hollow wall standing
    When I run "break_wall" with:
      | verb   | radius | distance   |
      | <verb> | 300    | <distance> |
    Then the output is "holds"

    Examples:
      | verb     | distance |
      | pebble   | 301      |
      | yell     | 0        |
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
      | minimum | distance   | yell  | -1       |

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

  Scenario: A living wanderer with an empty hand picks up a storm seed that it touches
    When I run "take_storm" with:
      | lying | touching | alive | holding |
      | true  | true     | true  | false   |
    Then the output is "grabs"

  Scenario Outline: A storm seed stays when it is gone, out of reach, the wanderer is dead, or the hand is full
    When I run "take_storm" with:
      | lying   | touching   | alive   | holding   |
      | <lying> | <touching> | <alive> | <holding> |
    Then the output is "stays"

    Examples:
      | lying | touching | alive | holding |
      | false | true     | true  | false   |
      | true  | false    | true  | false   |
      | true  | true     | false | false   |
      | true  | true     | true  | true    |

  Scenario Outline: A hint shows while the wanderer is in its area, edges included
    When I run "read_hint" with:
      | x   | y   | left | top | right | bottom |
      | <x> | <y> | 100  | 40  | 500   | 860    |
    Then the output is "shown"

    Examples:
      | x   | y   |
      | 300 | 400 |
      | 100 | 40  |
      | 500 | 860 |

  Scenario Outline: A hint hides while the wanderer is out of its area
    When I run "read_hint" with:
      | x   | y   | left | top | right | bottom |
      | <x> | <y> | 100  | 40  | 500   | 860    |
    Then the output is "hidden"

    Examples:
      | x   | y   |
      | 99  | 400 |
      | 501 | 400 |
      | 300 | 39  |
      | 300 | 861 |
