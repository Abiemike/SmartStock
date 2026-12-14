public sealed class InventoryItemNotFoundException : InvalidOperationException
{
    public InventoryItemNotFoundException(string itemName)
        : base($"{itemName} not found.")
    {
    }
}
