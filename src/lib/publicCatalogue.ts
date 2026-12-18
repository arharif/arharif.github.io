import type { ContentRecord, TopicRecord } from '../content/types';

// Only bundled, individually authored notes are available during outages.
// Never replay cached CMS records that may have since been withdrawn.
export const fieldNotes: ContentRecord[] = [
  {
    slug: 'x1-field-notes-recovery-clock', title: 'When does the recovery clock stop?',
    excerpt: 'A restored service can still leave customers waiting. A small exercise for testing the difference.',
    tags: ['resilience', 'security', 'recovery', 'GRC'],
    body: `Imagine a checkout that can take payments again after twenty minutes. The operations team declares success. A merchant still sees yesterday’s balance. Both observations can be true.

## Run the exercise backwards

Start with the last person who depends on the service. Ask what they would need to see before they could resume work. A shop may need a receipt, a reliable balance and a way to check transactions submitted during the outage.

Now put three marks on a timeline. Record when the infrastructure returned, when a new transaction completed and when the backlog reconciled. Assign a witness and an evidence source to each mark.

## Make the decision visible

Before the next exercise, agree which mark satisfies the business objective and who can accept an exception. If the backlog can wait, record how long and what the merchant will be told. A single recovery time without that context hides the most useful part of the exercise.`
  },
  {
    slug: 'x1-field-notes-evidence', title: 'The missing row in an access review',
    excerpt: 'What a signed spreadsheet can tell an auditor, and what it leaves unanswered.',
    tags: ['technology', 'identity', 'evidence', 'audit', 'IAM'],
    body: `A reviewer signs every row in a spreadsheet. A month later, a former contractor still has access through a separate group. The signature tells us who reviewed the list. It says very little about how the list was built.

## Test the boundary

Pick one account from the application itself and trace it back to the review. Then reverse the direction. Pick a removal decision and find the resulting change in the application. These two checks answer different questions about completeness and execution.

## Keep the exception

If an account is missing, preserve the extraction date, the filter that excluded it and the person responsible for correcting the scope. Repeat the extraction and reconcile the difference before closing the finding. In a training exercise, use synthetic accounts throughout.`
  }
].map(note => ({ ...note, id: note.slug, topicId: 'x1-notes', contentType: 'field_note', status: 'published', authorName: 'X1', createdAt: '2026-12-18', updatedAt: '2026-12-18' }));

export async function assembleCatalogue(topics: Promise<TopicRecord[]>, articles: Promise<ContentRecord[]>) {
  const [index, feed] = await Promise.allSettled([topics, articles]);
  const rows = feed.status === 'fulfilled' ? feed.value.filter(r => r.status === 'published' && (!r.topic || r.topic.status !== 'draft')) : fieldNotes;
  const byId = new Map<string, TopicRecord>();
  if (index.status === 'fulfilled') for (const topic of index.value) {
    if (topic.status !== 'draft') byId.set(topic.id, topic);
  }
  for (const row of rows) if (row.topic) byId.set(row.topic.id, row.topic);
  return { topics: [...byId.values()], rows, limited: index.status === 'rejected' || feed.status === 'rejected' };
}
