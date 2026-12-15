window.LC_PY = window.LC_PY || {};
Object.assign(window.LC_PY, {
  "reverse-linked-list": {
    starter: `def reverseList(head: Optional[ListNode]) -> Optional[ListNode]:
    # ListNode: .val, .next
    # Dica: três ponteiros — prev, curr e nxt.
    pass
`,
    solution: `def reverseList(head: Optional[ListNode]) -> Optional[ListNode]:
    prev, curr = None, head
    while curr:
        nxt = curr.next   # guarda o resto antes de inverter a seta
        curr.next = prev
        prev = curr
        curr = nxt
    return prev
`,
  },
  "middle-linked-list": {
    starter: `def middleNode(head: Optional[ListNode]) -> Optional[ListNode]:
    # ListNode: .val, .next
    # Dica: um ponteiro anda 1, o outro anda 2.
    pass
`,
    solution: `def middleNode(head: Optional[ListNode]) -> Optional[ListNode]:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow
`,
  },
  "merge-two-sorted-lists": {
    starter: `def mergeTwoLists(list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]:
    # ListNode: .val, .next
    # Dica: um nó dummy evita tratar a cabeça como caso especial.
    pass
`,
    solution: `def mergeTwoLists(list1: Optional[ListNode], list2: Optional[ListNode]) -> Optional[ListNode]:
    dummy = tail = ListNode()
    while list1 and list2:
        if list1.val <= list2.val:
            tail.next = list1
            list1 = list1.next
        else:
            tail.next = list2
            list2 = list2.next
        tail = tail.next
    tail.next = list1 or list2   # pendura o que sobrou
    return dummy.next
`,
  },
  "palindrome-linked-list": {
    starter: `def isPalindrome(head: Optional[ListNode]) -> bool:
    # ListNode: .val, .next
    # Dica: ache o meio, inverta a segunda metade e compare.
    pass
`,
    solution: `def isPalindrome(head: Optional[ListNode]) -> bool:
    # 1. acha o meio
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    # 2. inverte a segunda metade
    prev = None
    while slow:
        nxt = slow.next
        slow.next = prev
        prev = slow
        slow = nxt
    # 3. compara as duas metades
    a, b = head, prev
    while b:
        if a.val != b.val:
            return False
        a = a.next
        b = b.next
    return True
`,
  },
  "remove-nth-from-end": {
    starter: `def removeNthFromEnd(head: Optional[ListNode], n: int) -> Optional[ListNode]:
    # ListNode: .val, .next
    # Dica: dummy + dois ponteiros separados por n nós.
    pass
`,
    solution: `def removeNthFromEnd(head: Optional[ListNode], n: int) -> Optional[ListNode]:
    dummy = ListNode(0, head)
    fast = slow = dummy
    for _ in range(n):
        fast = fast.next
    while fast.next:
        fast = fast.next
        slow = slow.next
    slow.next = slow.next.next   # slow está logo antes do nó a remover
    return dummy.next
`,
  },
  "reorder-list": {
    starter: `def reorderList(head: Optional[ListNode]) -> None:
    # ListNode: .val, .next — modifique a lista in-place.
    # Dica: meio -> inverter a 2a metade -> intercalar.
    pass
`,
    solution: `def reorderList(head: Optional[ListNode]) -> None:
    if not head or not head.next:
        return
    # 1. acha o fim da primeira metade
    slow = fast = head
    while fast.next and fast.next.next:
        slow = slow.next
        fast = fast.next.next
    # 2. corta e inverte a segunda metade
    second = slow.next
    slow.next = None
    prev = None
    while second:
        nxt = second.next
        second.next = prev
        prev = second
        second = nxt
    # 3. intercala
    a, b = head, prev
    while b:
        an, bn = a.next, b.next
        a.next = b
        b.next = an
        a, b = an, bn
`,
  },
  "reverse-nodes-k-group": {
    starter: `def reverseKGroup(head: Optional[ListNode], k: int) -> Optional[ListNode]:
    # ListNode: .val, .next
    # Dica: dummy + para cada grupo: checar se tem k nós, inverter, religar.
    pass
`,
    solution: `def reverseKGroup(head: Optional[ListNode], k: int) -> Optional[ListNode]:
    dummy = ListNode(0, head)
    group_prev = dummy
    while True:
        # acha o k-ésimo nó do grupo (se não houver, acabou)
        kth = group_prev
        for _ in range(k):
            kth = kth.next
            if not kth:
                return dummy.next
        group_next = kth.next
        # inverte o grupo; o primeiro nó passa a apontar para group_next
        prev, curr = group_next, group_prev.next
        while curr is not group_next:
            nxt = curr.next
            curr.next = prev
            prev = curr
            curr = nxt
        old_first = group_prev.next
        group_prev.next = kth      # kth virou o início do grupo
        group_prev = old_first     # o antigo primeiro virou o último
`,
  },
});
