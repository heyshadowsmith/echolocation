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

  Scenario Outline: A clap, another sound, or a ripple that falls short, leaves a hollow wall standing
    When I run "break_wall" with:
      | verb   | radius | distance   |
      | <verb> | 300    | <distance> |
    Then the output is "holds"

    Examples:
      | verb     | distance |
      | pebble   | 301      |
      | clap     | 0        |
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
