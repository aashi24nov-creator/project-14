import React, { useEffect, useState } from 'react';
import { BookOpen, Search, Loader2, AlertCircle } from 'lucide-react';
import type { KnowledgeDocument, RagRetrievalMatch } from '../shared/types.ts';

const CATEGORIES: Array<'All' | KnowledgeDocument['category']> = [
  'All',
  'Machinery',
  'Decomposer',
  'Biomass',
  'Composting',
  'Biochar',
  'Fodder',
  'Policy',
];

const QUICK_RAG_QUERIES = [
  'fast paddy sowing under 7 days happy seeder',
  'low cost decomposition spray for wheat stubble',
  'cotton stalks biochar and pyrolysis revenue',
  'Punjab government subsidy for zero burning',
];

export function KnowledgeBaseView() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [docError, setDocError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<'All' | KnowledgeDocument['category']>('All');

  // RAG Retrieval Tester state
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [ragResults, setRagResults] = useState<RagRetrievalMatch[] | null>(null);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/knowledge')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load agricultural knowledge base.');
        return res.json() as Promise<{ documents: KnowledgeDocument[] }>;
      })
      .then((data) => {
        if (active) {
          setDocuments(data.documents);
          setLoadingDocs(false);
        }
      })
      .catch((err) => {
        if (active) {
          setDocError(err instanceof Error ? err.message : 'Unable to fetch documents.');
          setLoadingDocs(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  async function runRagSearch(searchText: string) {
    const trimmed = searchText.trim();
    if (!trimmed) return;
    setQuery(trimmed);
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch('/api/rag/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, topK: 4 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'RAG search failed.');
      setRagResults(data.matches);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Error running retrieval.');
    } finally {
      setSearching(false);
    }
  }

  const filteredDocs =
    activeCategory === 'All'
      ? documents
      : documents.filter((d) => d.category === activeCategory);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#122017]">
          RAG Knowledge Base
        </h1>
        <span className="font-mono text-xs text-[#5B6B60]">
          7 indexed bulletins · TF-IDF
        </span>
      </div>

      {/* Live RAG Retrieval Tester */}
      <section className="surface-card rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#122017]">
          Retrieval Tester
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runRagSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#6A786E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about crop residue methods, subsidies, or turnaround windows..."
              className="w-full h-10 pl-10 pr-4 text-sm bg-[#F9FAF8] border border-[#D4DAD0] rounded-md text-[#18221B] placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#1F6B45]/25 focus:border-[#1F6B45]"
            />
          </div>
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="inline-flex items-center justify-center gap-2 h-10 px-5 text-sm font-semibold text-white bg-[#15623B] hover:bg-[#104E2E] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {searching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Retrieving</span>
              </>
            ) : (
              <span>Test Retrieval</span>
            )}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
          <span className="text-[#647268]">Try:</span>
          {QUICK_RAG_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => void runRagSearch(sample)}
              className="text-[#1F6B45] hover:text-[#185637] hover:underline underline-offset-2 text-left"
            >
              {sample}
            </button>
          ))}
        </div>

        {searchError && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{searchError}</span>
          </div>
        )}

        {ragResults && (
          <div className="pt-4 border-t border-[#ECEFE9] space-y-3">
            <div className="text-xs font-medium text-[#37443B]">
              Top {ragResults.length} retrieved sources for “{query}”
            </div>
            <div className="divide-y divide-[#ECEFE9]">
              {ragResults.map((match) => (
                <div key={match.docId} className="py-3.5 first:pt-1 last:pb-0">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#18221B]">
                        {match.title}
                      </div>
                      <div className="text-xs text-[#647268] mt-0.5">
                        {match.category} <span aria-hidden="true">·</span> {match.source}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-24 h-1.5 bg-[#E6EAE3] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1F6B45] rounded-full"
                          style={{ width: `${Math.round(match.score * 100)}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs tabular-nums font-medium text-[#18221B] w-10 text-right">
                        {Math.round(match.score * 100)}%
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[#4B594F] mt-1.5 leading-relaxed">
                    {match.excerpt}
                  </p>
                  {match.matchedTerms.length > 0 && (
                    <div className="text-xs text-[#647268] mt-1 font-mono">
                      Matched terms: {match.matchedTerms.join(', ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Indexed Corpus Browser */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#18221B]">
            Indexed Documents ({filteredDocs.length})
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EBEEE8] rounded-md">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === cat
                    ? 'bg-white text-[#18221B] shadow-xs'
                    : 'text-[#526056] hover:text-[#18221B]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loadingDocs ? (
          <div className="bg-white border border-[#E2E6DF] rounded-lg p-6 space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse space-y-2">
                <div className="h-4 bg-[#E6EAE3] rounded w-1/3" />
                <div className="h-3 bg-[#EFF2EC] rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : docError ? (
          <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-5 text-sm text-[#991B1B]">
            {docError}
          </div>
        ) : (
          <div className="bg-white border border-[#E2E6DF] rounded-lg divide-y divide-[#ECEFE9]">
            {filteredDocs.map((doc) => {
              const isOpen = expandedDocId === doc.id;
              return (
                <article key={doc.id} className="p-5">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                    <div className="space-y-1 max-w-3xl">
                      <div className="text-xs text-[#647268]">
                        <span>{doc.category}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{doc.source}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="font-mono tabular-nums">{doc.year}</span>
                      </div>
                      <h3 className="text-sm font-semibold text-[#18221B]">
                        {doc.title}
                      </h3>
                      <p className="text-sm text-[#4B594F] leading-relaxed">
                        {doc.summary}
                      </p>
                      <div className="text-xs text-[#647268] pt-1">
                        <span>Crops: {doc.crops.join(', ')}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Cost: {doc.costHintInrPerAcre}</span>
                        {doc.turnaroundDays > 0 && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="font-mono tabular-nums">
                              ~{doc.turnaroundDays} days
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpandedDocId(isOpen ? null : doc.id)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F6B45] hover:text-[#185637] whitespace-nowrap shrink-0 self-start"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>{isOpen ? 'Hide Full Text' : 'Read Full Text'}</span>
                    </button>
                  </div>
                  {isOpen && (
                    <div className="mt-4 pt-4 border-t border-[#ECEFE9] text-sm text-[#37443B] leading-relaxed max-w-4xl">
                      {doc.content}
                      <div className="mt-2.5 text-xs text-[#647268]">
                        Applicable states: {doc.states.join(', ')}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
