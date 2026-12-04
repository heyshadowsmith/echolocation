Feature: Draw the whole cave at the threshold

  Scenario Outline: The last ink reaches the farthest surface, never slower than a sound
    When I run "sweep_cave" with:
      | farthest   |
      | <farthest> |
    Then the output is "sweep"

    Examples:
      | farthest |
      | 5000     |
      | 1440     |
      | 1442     |
      | 0        |

  Scenario: The farthest surface is never a negative distance
    When I run "sweep_cave" with:
      | farthest |
      | -1       |
    Then the input is rejected by "minimum" of "distance"

  Scenario: A sweep must move
    When I check a "sweep" with:
      | speed | lasts |
      | 0     | 3600  |
    Then the value is rejected by "exclusiveMinimum" of "speed"

  Scenario: A storm lights the whole cave for a short time
    When I run "light_storm" with:
      | farthest |
      | 2400     |
    Then the output is "storm_light"

  Scenario: A storm needs a distance
    When I run "light_storm" with:
      | farthest |
      | -1       |
    Then the input is rejected by "minimum" of "distance"

  Scenario Outline: A burning storm burns down by one step
    When I run "burn_storm" with:
      | left   | dt   |
      | <left> | <dt> |
    Then the output is "burning":
      | left    |
      | <after> |

    Examples:
      | left | dt   | after |
      | 2    | 0.25 | 1.75  |
      | 0.5  | 0.25 | 0.25  |

  Scenario Outline: A storm goes out when its time is over
    When I run "burn_storm" with:
      | left   | dt   |
      | <left> | <dt> |
    Then the output is "burnt_out"

    Examples:
      | left | dt   |
      | 0.25 | 0.25 |
      | 0    | 0.1  |

  Scenario: A burning storm needs a step
    When I run "burn_storm" with:
      | left | dt |
      | 2    | 0  |
    Then the input is rejected by "exclusiveMinimum" of "step"

  Scenario Outline: A hidden echo stone calls at a fixed interval
    When I run "call_stone" with:
      | since   | dt   | every |
      | <since> | 0.25 | 4     |
    Then the output is "calls"

    Examples:
      | since |
      | 3.75  |
      | 6     |

  Scenario: A hidden echo stone counts the time until its next call
    When I run "call_stone" with:
      | since | dt   | every |
      | 3.5   | 0.25 | 4     |
    Then the output is "waits":
      | since |
      | 3.75  |

  Scenario Outline: A found stone lights the cave near it, and the last stone lights the whole cave
    When I run "glow_stone" with:
      | found   | total   |
      | <found> | <total> |
    Then the output is "stone_glow":
      | last_one   |
      | <last_one> |

    Examples:
      | found | total | last_one |
      | 1     | 3     | false    |
      | 2     | 3     | false    |
      | 3     | 3     | true     |
      | 1     | 1     | true     |
