import re

with open("paper.content.txt", "r", encoding="utf-8") as f:
    text = f.read()

# Look for equations or terms
for match in re.finditer(
    r".{0,50}(n_o|n_e|alpha|absorption|refractive)\b.{0,50}", text, re.IGNORECASE
):
    print(match.group(0).replace("\n", " "))
