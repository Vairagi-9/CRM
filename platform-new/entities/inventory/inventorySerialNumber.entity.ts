const inventorySerialNumberEntity = (ExpressValidator: any) =>
  ExpressValidator.stringValidator([
    { name: 'serial_number', param: true, mandatory: true, maxLength: 255, message: 'Invalid serial number' },
  ]);

export default inventorySerialNumberEntity;
