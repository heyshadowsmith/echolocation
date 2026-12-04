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

  Scenario: A pebble bursts a nest eye into two fast hatchlings
    When I run "hit_creature" with:
      | creature |
      | nest     |
    Then the output is "hatched":
      | young |
      | 2     |

  Scenario Outline: A fall onto the top of a creature squashes it, and the wanderer bounces up
    When I run "stomp_creature" with:
      | creature   | fall_speed | depth   | reach |
      | <creature> | 300        | <depth> | 16    |
    Then the output is "squashed":
      | creature   |
      | <creature> |

    Examples:
      | creature  | depth |
      | hunter    | 0     |
      | eye       | 16    |
      | hatchling | 4     |
      | spider    | 8     |

  Scenario: A fall onto a nest eye bursts it into two fast hatchlings
    When I run "stomp_creature" with:
      | creature | fall_speed | depth | reach |
      | nest     | 300        | 10    | 16    |
    Then the output is "burst":
      | young |
      | 2     |

  Scenario Outline: A touch from the side or from below is not a stomp
    When I run "stomp_creature" with:
      | creature | fall_speed   | depth   | reach |
      | hunter   | <fall_speed> | <depth> | 16    |
    Then the output is "missed"

    Examples:
      | fall_speed | depth |
      | 300        | 17    |
      | 0          | 4     |
      | -200       | 4     |

  Scenario: A stomp needs a reach
    When I run "stomp_creature" with:
      | creature | fall_speed | depth | reach |
      | hunter   | 300        | 4     | 0     |
    Then the input is rejected by "exclusiveMinimum" of "size"

