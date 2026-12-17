---
title: "{{ replace .File.ContentBaseName "-" " " | title }}"
authors:
  - "First Author"
  - "Soteris Demetriou"
venue: "CONF 'YY"
year: {{ now.Year }}
type: conference   # conference, journal, workshop, patent or other
topics: []         # one to three keys from data/topics.yaml
# award: "Best Paper Award"
links:
  pdf: "https://..."
  # preprint: "https://arxiv.org/abs/..."
  # doi: "https://doi.org/..."
  # code: "https://github.com/..."
  # video: "https://www.youtube.com/watch?v=..."
  # slides: "https://..."
---
