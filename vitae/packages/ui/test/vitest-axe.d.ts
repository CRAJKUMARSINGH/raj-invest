declare global {
  namespace Chai {
    interface Assertion {
      toHaveNoViolations(): unknown;
    }
  }
}

export {};
