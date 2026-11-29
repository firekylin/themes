'use strict';

const navigation = document.querySelector('.post > .toc-container');
const list = navigation?.querySelector('ul');
if (list) {
  const headings = document.querySelectorAll('.post-content h2[id], .post-content h3[id]');
  for (const heading of headings) {
    const item = document.createElement('li');
    const link = document.createElement('a');
    link.href = '#' + encodeURIComponent(heading.id);
    link.textContent = heading.textContent;
    item.append(link);
    list.append(item);
  }
  navigation.hidden = headings.length === 0;
}
