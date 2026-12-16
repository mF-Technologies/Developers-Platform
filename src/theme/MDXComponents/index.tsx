import React, {type ComponentProps} from 'react';
import OriginalComponents from '@theme-original/MDXComponents';

function DocTable(props: ComponentProps<'table'>) {
  return <div className="doc-table-scroll"><table {...props} /></div>;
}

function DocTableCell({children, ...props}: ComponentProps<'td'>) {
  const value = React.isValidElement<{children?: React.ReactNode}>(children)
    && children.type === OriginalComponents.code ? children.props.children : null;
  if (typeof value !== 'string') return <td {...props}>{children}</td>;
  if (/^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|TRACE)$/.test(value)) {
    return <td {...props}><span className={`api-method doc-method ${value.toLowerCase()}`}>{value}</span></td>;
  }
  if (!/^\/\S+$/.test(value)) return <td {...props}>{children}</td>;
  return (
    <td {...props}>
      <code>
        {value.split(/(?=\/)/).map((segment, index) => (
          <React.Fragment key={index}>{index > 0 && <wbr />}{segment}</React.Fragment>
        ))}
      </code>
    </td>
  );
}

export default {...OriginalComponents, table: DocTable, td: DocTableCell};
