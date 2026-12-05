declare module "nerdamer/all" {
  interface NerdamerExpression { toString(): string; }
  interface NerdamerStatic {
    (expression: string): NerdamerExpression;
    diff(expression: string, variable: string): NerdamerExpression;
  }
  const nerdamer: NerdamerStatic;
  export default nerdamer;
}
