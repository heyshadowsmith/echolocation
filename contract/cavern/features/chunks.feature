Feature: Choose and count the chunks of a cavern

  Scenario Outline: A chunk is chosen by its depth, its place and a pick
    When I run "choose_chunk" with:
      | depth   | index   | pick   |
      | <depth> | <index> | <pick> |
    Then the output is "chunk":
      | kind   |
      | <kind> |

    Examples:
      | depth | index | pick | kind    |
      | 1     | 0     | 0    | run     |
      | 1     | 0     | 0.99 | climb   |
      | 1     | 3     | 0.5  | moss    |
      | 3     | 2     | 0.95 | well    |
      | 6     | 4     | 0.7  | descend |
      | 8     | 5     | 0.6  | hunter  |

  Scenario Outline: A chunk request that breaks a rule is rejected
    When I run "choose_chunk" with:
      | depth   | index   | pick   |
      | <depth> | <index> | <pick> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule             | definition | depth | index | pick |
      | minimum          | depth      | 0     | 0     | 0.5  |
      | minimum          | index      | 1     | -1    | 0.5  |
      | minimum          | pick       | 1     | 0     | -0.1 |
      | exclusiveMaximum | pick       | 1     | 0     | 1    |

  Scenario: A chunk request needs each value
    When I run "choose_chunk" with:
      | depth |
      | 1     |
    Then the input is rejected by "required" of "chunk_request"

  Scenario Outline: A chunk needs a known kind
    When I check a "chunk" with:
      | kind   |
      | <kind> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | kind |
      | enum     | chunk_kind | maze |
      | required | chunk      |      |

  Scenario Outline: A cavern has 4 chunks more than its depth, up to 12
    When I run "count_chunks" with:
      | depth   |
      | <depth> |
    Then the output is "chunk_count":
      | chunks   |
      | <chunks> |

    Examples:
      | depth | chunks |
      | 1     | 5      |
      | 8     | 12     |
      | 30    | 12     |

  Scenario: A count request needs a depth
    When I run "count_chunks" with:
      | depth |
      |       |
    Then the input is rejected by "required" of "count_request"

  Scenario Outline: A count of chunks is from 0
    When I check a "chunk_count" with:
      | chunks   |
      | <chunks> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition  | chunks |
      | minimum  | count       | -1     |
      | required | chunk_count |        |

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

  Scenario: A key request needs each value
    When I run "key_of_depth" with:
      | depth |
      | 1     |
    Then the input is rejected by "required" of "key_request"

  Scenario Outline: A key needs a root and a known mode
    When I check a "cavern_key" with:
      | root | mode   |
      | 2    | <mode> |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | mode    |
      | enum     | mode_name  | lydian  |
      | required | cavern_key |         |
