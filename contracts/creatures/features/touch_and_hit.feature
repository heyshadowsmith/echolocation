Feature: Touch a creature, or hit it with a pebble

  Scenario Outline: A creature that is not a hunter on patrol kills on touch
    When I run "touch_creature" with:
      | creature   | mode   |
      | <creature> | <mode> |
    Then the output is "deadly":
      | creature   |
      | <creature> |

    Examples:
      | creature  | mode   |
      | hunter    | charge |
      | hunter    | search |
      | eye       |        |
      | nest      |        |
      | hatchling |        |
      | spider    |        |

  Scenario: A hunter on patrol does not notice the player
    When I run "touch_creature" with:
      | creature | mode   |
      | hunter   | patrol |
    Then the output is "harmless"

  Scenario: A touch needs a known creature
    When I run "touch_creature" with:
      | creature |
      | bat      |
    Then the input is rejected by "enum" of "creature"

  Scenario Outline: A pebble kills each creature but a nest eye
    When I run "hit_creature" with:
      | creature   |
      | <creature> |
    Then the output is "slain":
      | creature   |
      | <creature> |

    Examples:
      | creature  |
      | hunter    |
      | eye       |
      | hatchling |
      | spider    |

  Scenario: A pebble bursts a nest eye into two small, fast eyes
    When I run "hit_creature" with:
      | creature |
      | nest     |
    Then the output is "hatched":
      | young | radius | speed |
      | 2     | 7      | 1.7   |
