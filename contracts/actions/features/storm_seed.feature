Feature: Throw a storm seed

  Scenario: A wanderer that holds a storm seed throws the seed
    When I run "choose_throw" with:
      | holding |
      | true    |
    Then the output is "seed"

  Scenario: A wanderer with an empty hand throws a pebble
    When I run "choose_throw" with:
      | holding |
      | false   |
    Then the output is "pebble"

  Scenario Outline: A thrown seed bursts at its first bounce, or when it stops
    When I run "burst_seed" with:
      | bounces   | stopped   |
      | <bounces> | <stopped> |
    Then the output is "bursts"

    Examples:
      | bounces | stopped |
      | 1       | false   |
      | 3       | false   |
      | 0       | true    |

  Scenario: A thrown seed flies on before its first bounce
    When I run "burst_seed" with:
      | bounces | stopped |
      | 0       | false   |
    Then the output is "flies"

  Scenario: A seed cannot bounce less than no times
    When I run "burst_seed" with:
      | bounces | stopped |
      | -1      | false   |
    Then the input is rejected by "minimum" of "count"
