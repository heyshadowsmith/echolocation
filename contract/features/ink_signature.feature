Feature: The ink signature of a material

  Scenario Outline: Each material shows its own ink
    When I run "ink_signature" with:
      | material   |
      | <material> |
    Then the output is "ink":
      | color   | reflects   |
      | <color> | <reflects> |

    Examples:
      | material | color   | reflects |
      | stone    | #F5F5F5 | true     |
      | moss     | #3A5A40 | false    |
      | hazard   | #FF2A4B | true     |
      | chime    | #00F0FF | true     |
      | exit     | #FFD166 | true     |

  Scenario Outline: An ink request that breaks a rule is rejected
    When I run "ink_signature" with:
      | material   |
      | <material> |
    Then the input is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition  | material |
      | enum     | material    | glass    |
      | required | ink_request |          |

  Scenario Outline: An ink needs a color in hexadecimal
    When I check an "ink" with:
      | color   | reflects |
      | <color> | true     |
    Then the value is rejected by "<rule>" of "<definition>"

    Examples:
      | rule     | definition | color   |
      | pattern  | color      | white   |
      | required | ink        |         |
