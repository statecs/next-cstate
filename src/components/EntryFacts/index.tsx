import React from 'react';
import type { Fact } from '@/components/PageHeader/structure';

interface EntryFactsProps {
    facts: Fact[];
}

/** Role, tools and time of a project: side by side, or as rows on a phone. */
const EntryFacts: React.FC<EntryFactsProps> = ({ facts }) =>
    facts.length > 0 ? (
        <dl className="aurora-facts">
            {facts.map(([label, value]) => (
                <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
    ) : null;

export default EntryFacts;
