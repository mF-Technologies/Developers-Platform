import React, {type ComponentProps} from 'react';
import OriginalComponents from '@theme-original/MDXComponents';

function DocTable(props: ComponentProps<'table'>) {
  return <div className="doc-table-scroll"><table {...props} /></div>;
}

function DocTableCell({children, ...props}: ComponentProps<'td'>) {
  const value = React.isValidElement<{children?: React.ReactNode}>(children)
    && children.type === OriginalComponents.code ? children.props.children : null;
  const operation = typeof value === 'string' && /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) (\/\S+)$/.exec(value);
  if (!operation) return <td {...props}>{children}</td>;

  const [, method, path] = operation;
  return (
    <td {...props}>
      <code className="doc-operation">
        {method}{' '}
        <span>{path.split(/(?=\/)/).map((segment, index) => (
          <React.Fragment key={index}>{index > 0 && <wbr />}{segment}</React.Fragment>
        ))}</span>
      </code>
    </td>
  );
}

export default {...OriginalComponents, table: DocTable, td: DocTableCell};
