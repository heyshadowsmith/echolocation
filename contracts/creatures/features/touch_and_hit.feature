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
    Then the output is "harmless":
      | creature |
      | hunter   |

  Scenario: A touch needs a known creature
    When I run "touch_creature" with:
      | creature |
      | bat      |
    Then the input is rejected by "enum" of "creature"

  Scenario: A touch needs a creature
    When I run "touch_creature" with:
      | mode   |
      | patrol |
    Then the input is rejected by "required" of "touch_request"

  Scenario Outline: A touch names the creature
    When I check a "<definition>" with:
      | creature |
      |          |
    Then the value is rejected by "required" of "<definition>"

    Examples:
      | definition |
      | deadly     |
      | harmless   |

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

  Scenario: A hit needs a creature
    When I run "hit_creature" with:
      | creature |
      |          |
    Then the input is rejected by "required" of "hit_request"

  Scenario: A slain creature is named
    When I check a "slain" with:
      | creature |
      |          |
    Then the value is rejected by "required" of "slain"

  Scenario: A hatch needs its young
    When I check a "hatched" with:
      | young | radius |
      | 2     | 7      |
    Then the value is rejected by "required" of "hatched"
