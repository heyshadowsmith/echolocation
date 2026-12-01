Feature: Check a built chunk

  Scenario Outline: A chunk in reach, with its creatures in place, is fair
    When I run "check_chunk" with:
      | kind   | depth   | index | gaps   | rises   | spans   | hunters   | eyes   | nests   | spiders   | chimes   |
      | <kind> | <depth> | 1     | <gaps> | <rises> | <spans> | <hunters> | <eyes> | <nests> | <spiders> | <chimes> |
    Then the output is "fair":
      | kind   |
      | <kind> |

    Examples:
      | kind     | depth | gaps       | rises       | spans       | hunters | eyes | nests | spiders | chimes |
      | run      | 1     | [0]        | [60]        | [300]       | 0       | 0    | 0     | 0       | 0      |
      | pit      | 1     | [130]      | [0]         | [250]       | 0       | 0    | 0     | 0       | 0      |
      | pit      | 1     | [94]       | [60]        | [250]       | 0       | 0    | 0     | 0       | 0      |
      | chasm    | 2     | [212]      | [0]         | [250]       | 0       | 0    | 0     | 0       | 0      |
      | ledge    | 2     | [0, 0]     | [0, 120]    | [200, 250]  | 0       | 0    | 0     | 0       | 0      |
      | shaft    | 3     | [0, 0]     | [0, 270]    | [200, 250]  | 0       | 0    | 0     | 1       | 0      |
      | well     | 3     | [0, 110]   | [0, 270]    | [150, 250]  | 0       | 0    | 0     | 1       | 0      |
      | tower    | 3     | [0, 0]     | [0, 390]    | [200, 250]  | 0       | 0    | 0     | 0       | 0      |
      | crumble  | 2     | [70, 60]   | [0, -30]    | [85, 200]   | 0       | 0    | 0     | 0       | 0      |
      | hunter   | 2     | [0, 0, 0]  | [0, 0, 0]   | [70, 400, 70] | 1     | 0    | 0     | 0       | 0      |
      | eye      | 3     | [0, 0, 0]  | [0, 0, 0]   | [150, 120, 150] | 0   | 1    | 1     | 0       | 0      |
      | gauntlet | 2     | [70, 60]   | [30, -60]   | [90, 250]   | 0       | 0    | 0     | 0       | 1      |

  Scenario: A check needs a gap, a rise and a span for each step
    When I run "check_chunk" with:
      | kind | depth | index | gaps   | rises | spans | hunters | eyes | nests | spiders | chimes |
      | run  | 1     | 1     | [0, 0] | [0]   | [300] | 0       | 0    | 0     | 0       | 0      |
    Then the input is rejected by "one_span_for_each_step" of "check_request"

  Scenario: A check needs each value
    When I run "check_chunk" with:
      | kind | depth |
      | run  | 1     |
    Then the input is rejected by "required" of "check_request"

  Scenario: A fair chunk names its kind
    When I check a "fair" with:
      | kind |
      |      |
    Then the value is rejected by "required" of "fair"
