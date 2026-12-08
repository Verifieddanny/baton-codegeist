# Baton privacy policy

_Last updated: December 8, 2026_

Baton is a Forge app for Jira and Confluence that helps people hand over their work before time away. It is built and maintained by Daniel Nwachukwu, an independent developer.

## Where Baton runs
Baton runs entirely on Atlassian's Forge platform. It has **no servers of its own** and sends no data outside Atlassian. Every Jira and Confluence request runs as the person using the app, so Baton can only see what that person can already see.

## What Baton reads
When you build a handover pack, Baton reads the following from Jira:
- the open issues assigned to the person going away, with their links, due dates, comments and edit history;
- the people involved in those issues;
- the issues that person watches.

It also reads the list of Confluence spaces when you choose where to publish a handover page.

## What Baton stores
Baton keeps the following in Forge storage, which Atlassian hosts with your site:
- **Handover packs:** the people involved (Atlassian account ID, display name, avatar URL), issue keys and summaries, risk reasons, suggested successors, and any personal notes you write.
- **Indexes:** which packs a person created, owns or received.
- **Handover trails per issue:** who passed the issue to whom, when, and the handover note.

Baton stores no email addresses, passwords or API tokens.

## What Baton writes
Only when you click **Pass the baton**, or confirm the action in Rovo, Baton:
- reassigns the chosen issues;
- posts a handover comment that @mentions the new owner;
- optionally creates a Confluence handover page.

All of this is done as you.

## AI
Baton makes no calls to large language models. Its scoring and handover notes are computed by plain code. If you use the Baton agent in Rovo, Atlassian's Rovo terms apply to that conversation.

## Retention and deletion
Data stays in your site's Forge storage until the app is uninstalled. After that, Atlassian handles it under its Forge data retention policy. To have Baton data removed sooner, contact the address below.

## Contact
Questions or requests: open an issue on the project's GitHub repository, or use the support contact listed on the installation page.
