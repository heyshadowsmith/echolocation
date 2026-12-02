Feature: Choose and count the chunks of a cavern

  Scenario Outline: A chunk is chosen for its depth and its place in the cavern
    When I run "choose_chunk" with:
      | depth   | count   | index   | pick   |
      | <depth> | <count> | <index> | <pick> |
    Then the output is "chunk"

    Examples:
      | depth | count | index | pick |
      | 1     | 5     | 0     | 0    |
      | 1     | 5     | 0     | 0.99 |
      | 1     | 5     | 2     | 0.5  |
      | 1     | 5     | 3     | 0.5  |
      | 1     | 5     | 4     | 0.99 |
      | 3     | 7     | 5     | 0.95 |
      | 8     | 12    | 5     | 0.6  |
      | 8     | 12    | 10    | 0.6  |

  Scenario Outline: A chunk request that breaks a rule is rejected
    When I run "choose_chunk" with:
      | depth   | count   | index   | pick   |
      | <depth> | <count> | <index> | <pick> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule                         | definition    | depth | count | index | pick |
      | minimum                      | depth         | 0     | 5     | 0     | 0.5  |
      | minimum                      | index         | 1     | 5     | -1    | 0.5  |
      | minimum                      | pick          | 1     | 5     | 0     | -0.1 |
      | exclusiveMaximum             | pick          | 1     | 5     | 0     | 1    |
      | places_a_chunk_in_the_cavern | chunk_request | 1     | 2     | 0     | 0.5  |
      | places_a_chunk_in_the_cavern | chunk_request | 1     | 5     | 5     | 0.5  |

  Scenario Outline: A chunk needs a known kind
    When I check a "chunk" with:
      | kind   |
      | <kind> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule | definition | kind |
      | enum | chunk_kind | maze |

  Scenario Outline: A cavern at any depth has chunks
    When I run "count_chunks" with:
      | depth   |
      | <depth> |
    Then the output is "chunk_count"

    Examples:
      | depth |
      | 1     |
      | 8     |
      | 30    |

  Scenario Outline: A count of chunks is from 0
    When I check a "chunk_count" with:
      | chunks   |
      | <chunks> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule    | definition | chunks |
      | minimum | count      | -1     |

  Scenario Outline: Each depth drops the key one semitone, in one of three modes
    When I run "key_of_depth" with:
      | depth   | pick   |
      | <depth> | <pick> |
    Then the output is "cavern_key":
      | root   | mode   |
      | <root> | <mode> |

    Examples:
      | depth | pick | root | mode     |
      | 1     | 0.1  | 11   | minor    |
      | 12    | 0.5  | 0    | dorian   |
      | 13    | 0.9  | 11   | phrygian |

  Scenario Outline: A key needs a root and a known mode
    When I check a "cavern_key" with:
      | root | mode   |
      | 2    | <mode> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule | definition | mode   |
      | enum | mode_name  | lydian |
