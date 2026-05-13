import ReactMarkdown from 'react-markdown';
import { PostQuote } from '../../api/types';

const mentionPattern = /(^|[\s(>])@([A-Za-z0-9_]{3,50})\b/g;
const quoteHeaderPattern = /^>\s*@([A-Za-z0-9_]{3,50}) wrote:\s*$/;

const attachQuoteLinks = (content: string, quotes: PostQuote[]) => {
  if (quotes.length === 0) {
    return content;
  }

  const lines = content.split('\n');
  const nextLines: string[] = [];
  let quoteCursor = 0;

  lines.forEach((line) => {
    nextLines.push(line);

    const match = line.trim().match(quoteHeaderPattern);
    if (!match) {
      return;
    }

    const quotedUsername = match[1];
    const quoteIndex = quotes.findIndex(
      (quote, index) => index >= quoteCursor && quote.authorUsername === quotedUsername,
    );

    if (quoteIndex === -1) {
      return;
    }

    nextLines.push(`> [Jump to quoted post](#post-${quotes[quoteIndex].id})`);
    quoteCursor = quoteIndex + 1;
  });

  return nextLines.join('\n');
};

const linkifyMentions = (content: string) => {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return segments
    .map((segment) => {
      if (segment.startsWith('```') && segment.endsWith('```')) {
        return segment;
      }

      return segment.replace(mentionPattern, (_match, prefix: string, username: string) => {
        return `${prefix}[@${username}](/u/${username})`;
      });
    })
    .join('');
};

export const MarkdownContent = ({
  content,
  className = '',
  quotes = [],
}: {
  content: string;
  className?: string;
  quotes?: PostQuote[];
}) => {
  const preparedContent = linkifyMentions(attachQuoteLinks(content, quotes));

  return (
    <div className={`max-w-none text-white/85 ${className}`}>
      <ReactMarkdown
        components={{
          h1(props) {
            return <h1 className="mt-6 text-2xl font-semibold tracking-tight text-white first:mt-0" {...props} />;
          },
          h2(props) {
            return <h2 className="mt-5 text-xl font-semibold tracking-tight text-white first:mt-0" {...props} />;
          },
          h3(props) {
            return <h3 className="mt-4 text-lg font-semibold text-white first:mt-0" {...props} />;
          },
          p(props) {
            return <p className="mt-3 leading-7 text-white/85 first:mt-0" {...props} />;
          },
          ul(props) {
            return <ul className="mt-3 list-disc space-y-2 pl-6 text-white/82 first:mt-0" {...props} />;
          },
          ol(props) {
            return <ol className="mt-3 list-decimal space-y-2 pl-6 text-white/82 first:mt-0" {...props} />;
          },
          li(props) {
            return <li className="leading-7" {...props} />;
          },
          blockquote(props) {
            return (
              <blockquote
                className="mt-4 rounded-r-xl border-l-4 border-cyan-300/35 bg-cyan-300/6 px-4 py-3 italic text-white/72 first:mt-0"
                {...props}
              />
            );
          },
          hr(props) {
            return <hr className="my-5 border-white/10" {...props} />;
          },
          strong(props) {
            return <strong className="font-semibold text-white" {...props} />;
          },
          em(props) {
            return <em className="text-white/82" {...props} />;
          },
          code(props) {
            const { children, className: codeClassName, ...rest } = props;
            const isInline = !String(codeClassName ?? '').includes('language-');

            if (isInline) {
              return (
                <code className="rounded bg-white/8 px-1 py-0.5 text-cyan-100" {...rest}>
                  {children}
                </code>
              );
            }

            return (
              <pre className="mt-4 overflow-x-auto rounded-2xl border border-white/10 bg-[#0f141b] p-4 text-sm text-cyan-100">
                <code className={codeClassName} {...rest}>
                  {children}
                </code>
              </pre>
            );
          },
          a(props) {
            const href = typeof props.href === 'string' ? props.href : '';
            const isInternal = href.startsWith('/') || href.startsWith('#');

            return (
              <a
                {...props}
                target={isInternal ? undefined : '_blank'}
                rel={isInternal ? undefined : 'noreferrer'}
                className="text-cyan-200 underline decoration-cyan-300/35 underline-offset-4 transition hover:text-cyan-100"
              />
            );
          },
          img(props) {
            const src = typeof props.src === 'string' ? props.src : '';
            const alt = typeof props.alt === 'string' ? props.alt : 'Embedded image';

            return (
              <img
                {...props}
                src={src}
                alt={alt}
                loading="lazy"
                className="mt-4 max-h-[28rem] w-full rounded-2xl border border-white/10 bg-black/20 object-contain shadow-[0_24px_60px_rgba(0,0,0,0.28)] first:mt-0"
              />
            );
          },
        }}
      >
        {preparedContent}
      </ReactMarkdown>
    </div>
  );
};
